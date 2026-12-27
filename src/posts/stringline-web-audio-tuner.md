---
title: "Building a guitar tuner with Web Audio"
date: "2026-12-27"
slug: "stringline-web-audio-tuner"
description: "Inside Stringline’s pitch detector, from a plucked low E to a steady reading in cents. Includes a repeatable test without a microphone."
tags: ["Web Audio", "JavaScript", "Stringline"]
---

Play the low E on a guitar and watch the needle just after the pick hits the string. The pitch can start sharp, settle, then jump as the note fades. A tuner that faithfully displays every measurement is surprisingly hard to tune with.

I built [Stringline](/tuner/) around two separate questions. What pitch is in this slice of audio? How much of that measurement should reach the player?

## How much sound fits in a frame?

Stringline reads a waveform from a Web Audio analyser. Although the property is called `fftSize`, the detector uses the time-domain samples. The important unit here is a period, the time it takes the waveform to repeat.

At 48,000 samples per second, one cycle of a 110 Hz A spans roughly 436 samples. A low bass E takes about 1,165. To compare two complete cycles, a buffer of 2,048 samples would be too short for the bass note.

| Open string | Frequency | Samples per cycle at 48 kHz |
| --- | --- | --- |
| Guitar A2 | 110.00 Hz | 436 |
| Guitar E2 | 82.41 Hz | 582 |
| Bass E1 | 41.20 Hz | 1,165 |

The ordinary guitar preset uses 4,096 samples and bass uses 8,192. There’s a wrinkle when the audio device runs at a higher sample rate. The same number of samples covers less time. Here’s how the analysis window grows to handle it.

```js
function windowSize(size, sampleRate, lowestHz) {
  const minimum = 2 * Math.ceil(sampleRate / lowestHz)
  return Math.max(size, 2 ** Math.ceil(Math.log2(minimum)))
}
```

For a chromatic range starting at 30 Hz and a baseline size of 4,096, try 48,000 and 96,000. The answer changes from 4,096 to 8,192. Stringline can enlarge the analyser’s view of the recent waveform while keeping the same audio callback size.

## Finding the repeat

A guitar string produces a mixture of frequencies. Picking the strongest one can land an octave above the note you played. Stringline uses a YIN-style difference calculation. Slide a copy of the waveform past itself. At each offset, sum the squared differences between matching samples.

```js
function difference(samples, lag, length) {
  let sum = 0
  for (let i = 0; i < length; i++) {
    const delta = samples[i] - samples[i + lag]
    sum += delta * delta
  }
  return sum
}
```

Keep the comparison length fixed across offsets. Otherwise large offsets have fewer terms to add up and can look artificially good. The detector normalizes each score by the average difference up to that offset, looks for a convincing local minimum, then uses the neighboring scores to estimate a fractional offset.

That last step matters. A period of 436.36 samples falls between two entries in the table. Rounding the period to a whole sample throws away pitch information before we even draw the meter.

## A test without a microphone

Here’s a repeatable check using the detector in [Stringline’s tuning module](https://github.com/cdimascio/guitar-tuner-web/blob/dba214ce4e0031e7cef9468f069dc6c9bfe3a624/src/tuning.js). Run it as an ES module from the project root.

```js
import { detectPitch, INSTRUMENTS } from './src/tuning.js'

for (const hz of [82.41, 110, 111, 41.2]) {
  const { range, sampleSize } = INSTRUMENTS[hz < 50 ? 'bass' : 'guitar']
  const samples = Float32Array.from(
    { length: sampleSize },
    (_, i) => 0.2 * Math.sin(2 * Math.PI * hz * i / 48000)
  )
  const { frequency } = detectPitch(samples, 48000, range)
  console.log(hz, frequency?.toFixed(3))
}
```

I got 82.410, 110.000, 111.000 and 41.200 Hz. These clean sine waves check the arithmetic. A real instrument adds pick noise, overtones and decay. For a second experiment, mix in a second harmonic and gradually turn down the fundamental. Watch where the detector changes its mind about the octave.

## What the player sees

For a target of 110 Hz, a reading of 111 Hz is about 15.7 cents sharp. The calculation is `1200 * Math.log2(111 / 110)`. Double both frequencies and the difference in cents stays the same. That gives the needle a consistent meaning across the neck.

The display filter also looks at signal strength. A weak reading that jumps more than 90 cents from the last pitch needs repeated evidence before the needle moves. A stronger attack can get through sooner. A long moving average would calm the display but make the next string feel sluggish.

Try it on the [Drop D guide](/tuner/drop-d/). Pluck the sixth string, wait for it to fade, then strike the open fourth string. Both are D. The change in octave is exactly the kind of jump a tuner needs to accept promptly when you play it and question when a note is dying away.
