# EMBERVALE — An Open World to Cross

Cross a cooling volcano on foot or stag-back: follow the Pilgrim Road,
gather ember shards, light the beacons, and ring the Sunken Bell.

**Play:** https://zhiyeda-lab.github.io/embervale/

- WASD move · drag mouse to look · Shift run · Space jump
- E interact · F ride / dismount the ember stag · M full map
- 7 landmarks · 5-task story · rideable stag · 12 optional waystones
- All sound is procedural WebAudio (pentatonic pad, harp arpeggios,
  wind, birdsong, lake water, landmark motifs, the great bell) —
  original, no audio files.

Built with AI assistance (Muse + DeepSeek). Three.js, fully static,
no network requests at runtime. Touch devices get a virtual joystick
and action buttons; add `?fx=0` to disable post-processing on weak GPUs.

## Credits

All models, textures and sound in this game are original procedural
code — no third-party model or texture assets are included.
Character and stag proportions and the SDF-sculpting approach were
studied from [threejs-procedural-animals](https://github.com/majidmanzarpour/threejs-procedural-animals)
by Majid Manzarpour (MIT License); no code from that project is
included. Low-poly character references by
[Quaternius](https://quaternius.com/) (CC0) informed the villager
silhouettes; no Quaternius assets are included.

Vendored libraries (in `vendor/`, license texts alongside):
[postprocessing](https://github.com/pmndrs/postprocessing) v6.39.7 by
Raoul van Rüschen / pmndrs (Zlib) for bloom, colour grade and vignette;
[nipplejs](https://github.com/yoannmoinet/nipplejs) v1.0.4 by Yoann
Moinet (MIT) for the touch joystick; [ZzFX](https://github.com/KilledByAPixel/ZzFX)
micro synth by Frank Force (MIT, adapted in `src/zzfx.js` to share the
game AudioContext) layered into pickup/mount/jump sounds.

Downloads: [web build zip](embervale-web-build.zip) ·
[gameplay video](gameplay-embervale-75s.mp4)
