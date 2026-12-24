# Operator voice lines

Generated with the Piper text-to-speech engine (https://github.com/rhasspy/piper) using these voice models
from https://huggingface.co/rhasspy/piper-voices, then EQ / compression applied with ffmpeg:

| Folder | Operator | Piper voice | Voice dataset license |
|---|---|---|---|
| base | WRAITH | en_US-joe-medium | CC0 |
| heavy | BEAR | en_US-norman-medium (pitched down) | public domain (LibriVox) |
| colossal | BULWARK | en_US-bryce-medium (pitched down) | public domain |

Remaining generated lines: w1 and f1 are sped up, pitched up and overdriven to sound like barked commands;
radio reports (r*, ok) are band-limited to sound like a radio.

## Third-party clips (owner's choice)

`y4`, `y5` (both cut from one "Drop your weapon! Get those hands up!" clip; the quiet end of "weapon" lifted +4 dB), `c2`, `rs` and `rd` in all three
folders are clips the project owner supplied from www.voicy.network. Their original source and license are
unknown; they are **not** covered by the licenses above. y4/y5/c2 got a light room reverb, rs/rd the same
radio filter as the other radio reports.
