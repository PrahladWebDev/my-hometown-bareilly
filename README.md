# बरेली, Bareilly in 3D

An interactive 3D map of Bareilly: real streets, 280,000 houses at their real positions, 87 places from Bareilly to Nawabganj, Kathgodam and Nainital, the Nainital hills at their real heights, trains on the real tracks, day, evening and night, live weather, Hindi and sound.

**Live:** https://bareilly.prahladsingh.in

![Jhumka Tiraha in 3D](public/og.jpg)

## Run it

```bash
npm start
```

Open http://localhost:5180. No install is needed, only Node.

## Files

| Path | What |
|---|---|
| `public/index.html` | The whole app: scene, landmarks, trains, animals, sound |
| `public/city.json` | Streets, houses, railway tracks and place positions |
| `public/city.bin` | The same data made small for the browser. After a change to `city.json`, run `npm run pack` |
| `public/ground/` | Ground pictures, small ones for the start and sharp ones that load after it |
| `public/vendor`, `public/fonts` | Three.js and Baloo 2, served from this site |
| `scripts` | Local server and tests (`npm ci`, `npx playwright install chromium`, `npm test`) |
| `deploy`, `DEPLOY.md` | Nginx config, update script and the VPS guide |

## Credits

- House positions and sizes are real. Windows, doors, shops, signboards, tree kinds, poles and hoardings are made by code and are not copies of the real ones
- Streets and railways: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Shops, restaurants and hotels: 57 names and positions from OpenStreetMap (December 2026) and 4 from [Wikivoyage](https://en.wikivoyage.org/wiki/Bareilly) (CC BY-SA 4.0). Their buildings are not copies; only Ramada Encore is modelled from a photo
- Houses: [Google Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal/), CC BY 4.0
- [Web3D.World SDK](https://github.com/Zaniyar/web3d-world-sdk) in `public/web3d/`, Apache 2.0, © 2026 Zaniyar Jahany. An unchanged copy, used only when the city is shown inside web3d.world
- [Three.js](https://threejs.org), MIT · [Baloo 2](https://github.com/EkType/Baloo2), SIL Open Font License

## Sounds

The sounds are real recordings from freesound.org, CC0 or CC-BY. Names and links are in `public/sounds/credits.txt`. Keep that file, because CC-BY needs the credit.
