---
ads: true
title: "Tool selection with BERT: when should a chatbot look up an account?"
date: "2024-01-02"
updated: "2026-12-27"
description: "Fine-tune BERT, compare it with a keyword rule and count how often each would send a simple help question to an account service."
tags: ["LLM", "Agents", "BERT", "Python"]
slug: "llm-agents-lightweight-tool-selection-with-bert"
---

“What’s my available balance?”

“What does available balance mean?”

A rule that looks for *balance* sends both questions to the same tool. Only the first needs the customer's records. A help article can answer the second.

That pair is where I'd start testing a tool selector for a banking chatbot. Can a model pick up on the difference between *my* and *what does … mean*? And how often would it make the same mistake as a much simpler rule?

## Give the classifier one decision

For each question, decide whether the answer requires this customer's records. Use that decision to suggest a tool.

| Question | Label | Example action after routing |
| --- | --- | --- |
| What’s the minimum balance for free checking? | 0 | Search public help articles |
| What’s left in my checking account? | 1 | Look up the customer's balance |
| Where can I download a statement? | 0 | Search public help articles |
| Show me my last deposit. | 1 | Look up the customer's transactions |

This example uses synthetic questions and makes no banking calls. It assumes each question fits one of these two categories. A request to transfer money falls outside both, yet the classifier would still assign a label.

In an application, handle unsupported requests separately. Even a perfect prediction of class 1 leaves two decisions to the application. Which record does the user need? Is this user authorized to see it? Enforce access in the service and retrieve only the requested data.

## Measure the keyword rule first

Save the Python blocks in order in `route.py`. This first block runs on its own with `python3.12 route.py`. It prints each mistake so you can see what the counts mean.

```python
import re

cases = [
    ("What does available balance mean?", 0),
    ("What is my available balance?", 1),
    ("Are paper statements free?", 0),
    ("Show my latest statement.", 1),
    ("How long does a deposit take to clear?", 0),
    ("Has my paycheck arrived?", 1),
    ("Where is the nearest branch?", 0),
    ("How much do I have left in checking?", 1),
]

def keyword(text):
    pattern = r"\b(balance|statements?|transactions?)\b"
    return int(bool(re.search(pattern, text.lower())))

def report(name, predictions):
    unnecessary = missed = 0
    for (text, expected), predicted in zip(cases, predictions, strict=True):
        if predicted == expected:
            continue
        if predicted == 1:
            unnecessary += 1
        else:
            missed += 1
        print(name, "expected", expected, "got", predicted, text)
    print(name, "unnecessary lookups:", unnecessary, "missed lookups:", missed)

report("keyword", [keyword(text) for text, _ in cases])
```

The rule gets four of eight right. It requests two unnecessary lookups for the definition and paper statement questions. It misses two needed lookups for the paycheck and checking questions. These errors have different costs. One sends a public question to a private service. The other sends a customer who needs a specific answer to a general help page.

Keep those counts separate. A rule that always returns 0 would get the same four out of eight right and miss every question that needs account data.

## Fine-tune BERT

BERT reads the words in context. A classification layer turns its representation of the question into two scores. We'll train both the encoder and the new layer. This takes more memory than training just a classifier on fixed embeddings.

Use Python 3.12 in a virtual environment. These commands are for macOS or Linux.

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install torch transformers
```

Append this block to `route.py`. The first run downloads the [BERT tokenizer and model weights](https://huggingface.co/google-bert/bert-base-uncased). The example runs on the CPU and needs several gigabytes of free memory.

```python
import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

train = [
    ("How do I open an account?", 0),
    ("Explain pending transactions.", 0),
    ("When are monthly statements issued?", 0),
    ("What is the minimum balance?", 0),
    ("Do you charge for using an ATM?", 0),
    ("How do I set up direct deposit?", 0),
    ("List yesterday's transactions.", 1),
    ("Get my March statement.", 1),
    ("Tell me my savings balance.", 1),
    ("Did my rent payment go through?", 1),
    ("What did I spend at the grocery store?", 1),
    ("Show the last credit to my account.", 1),
]

torch.manual_seed(7)
checkpoint = "google-bert/bert-base-uncased"
tokenizer = AutoTokenizer.from_pretrained(checkpoint)
model = AutoModelForSequenceClassification.from_pretrained(
    checkpoint, num_labels=2, use_safetensors=True
)
optimizer = torch.optim.AdamW(model.parameters(), lr=2e-5)

def encode(texts):
    return tokenizer(texts, padding=True, truncation=True,
                     max_length=64, return_tensors="pt")

model.train()
for epoch in range(3):
    order = torch.randperm(len(train)).tolist()
    for i in range(0, len(order), 4):
        batch = [train[j] for j in order[i:i + 4]]
        inputs = encode([text for text, _ in batch])
        labels = torch.tensor([label for _, label in batch])
        optimizer.zero_grad(set_to_none=True)
        loss = model(**inputs, labels=labels).loss
        loss.backward()
        optimizer.step()
```

A warning about newly initialized classifier weights is expected. The pretrained checkpoint hasn't learned our labels. Each pass over 12 examples takes three batches of four. That's nine updates in all, enough to exercise the training loop. Don't expect reliable predictions from so little data.

## Compare mistakes on the same questions

Append this block and run `python route.py`. It turns off training behavior such as dropout, skips gradient tracking and converts the two raw scores into a pair of numbers that sum to one. Column 1 corresponds to the account lookup label we assigned during training.

```python
model.eval()
with torch.inference_mode():
    inputs = encode([text for text, _ in cases])
    scores = model(**inputs).logits.softmax(dim=-1)[:, 1].tolist()

report("bert", [int(score >= 0.5) for score in scores])
for (text, _), score in zip(cases, scores, strict=True):
    print(f"{score:.3f}", text)
```

Here's what happened in one CPU run with Python 3.12.6, PyTorch 2.5.1 and Transformers 4.47.1. Scores can vary across platforms and library versions.

| Router | Correct | Unnecessary lookups | Missed lookups |
| --- | ---: | ---: | ---: |
| Keyword rule | 4 of 8 | 2 | 2 |
| BERT at 0.5 | 5 of 8 | 0 | 3 |

BERT got one more answer right but missed three of the four questions that needed account data. Look at the opening pair. The definition scored 0.363 and the customer's balance request scored 0.388. Both went to help. The keyword rule made the opposite mistake and sent both to the account service.

In `train`, replace the first help example and the first account example with `("What is an overdraft fee?", 0)` and `("Was I charged an overdraft fee yesterday?", 1)`. That keeps the batch count and class balance fixed. Run the script again. In a second run with that change, the balance scores moved to 0.324 and 0.364. None of the eight decisions changed.

Once you use these eight cases to guide changes, they're development examples. Save a fresh set for your final comparison. Keep paraphrases of the same question in the same split so a near copy of a training example can't inflate your results.

## When to ask a follow-up

“Can I see my statements?” could mean “Is that feature available?” or “Open my statements.” Give the router a third option. Ask which one the customer wants.

Restore the original training examples, append this final block to `route.py` and run `python route.py` again.

```python
def route(score):
    if score >= 0.8:
        return "suggest account lookup"
    if score <= 0.2:
        return "search help"
    return "ask for clarification"

question = "Can I see my statements?"
with torch.inference_mode():
    logits = model(**encode([question])).logits
    score = logits.softmax(dim=-1)[0, 1].item()
print(route(score), score, question)
```

The model trained on the original examples scored this question 0.483, so the chatbot would ask. The catch? All eight earlier scores also fell between 0.2 and 0.8. We'd ask everyone, even the customer looking for the nearest branch.

Choose thresholds on validation data. A score of 0.8 doesn't establish that the model is right 80% of the time. With just these examples, I'd keep both routers in development.

Before deploying, I'd compare both approaches on representative held-out questions. Count unnecessary lookups, missed lookups and clarifications per 100 questions. Measure the 95th percentile routing time including tokenization. If the keyword rule makes fewer costly mistakes and runs faster, I'd ship the rule.

For a larger training pipeline, see the [Hugging Face sequence classification guide](https://huggingface.co/docs/transformers/tasks/sequence_classification).
