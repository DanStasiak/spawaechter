<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/spawaechter/main/custom_components/spawaechter/brand/logo%402x.png" width="420" alt="Spawächter"></p>

<p align="center"><b>The guardian for your hot tub in Home Assistant.</b><br>It warns you before the tub freezes and knows what it costs.</p>

[Deutsch](README.de.md)

<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/spawaechter/main/docs/page.webp" width="820" alt="The page of Spawächter"></p>

## What it does
- **Frost guard.** Does the tub have power? Did the pump run today? Is the water warm enough? Does the tub report a fault? If one answer is no, you see it at once, and it counts more while it freezes outside.
- **What it costs.** Today, 7 days, 30 days, and every day and month as a bar. With a sensor for grid power it also shows how much your sun or battery covers.
- **Messages.** To your phone, WhatsApp or e-mail: once for each thing, a daily reminder while it is open, and one when all is well again.
- **Rest or Bath with one tap.** Sets temperature and heating mode, and tells you when the water will be warm.
- **Care.** Remembers the filter and the change of water.
- **Every run in a log.** When pump and heater ran, for how long, how warm the water got and what it cost.
- **Ask the AI why (optional).** With an [AI Task](https://www.home-assistant.io/integrations/ai_task/) in Home Assistant, a button explains what drives the costs and names the one change that saves the most. It is asked only when you tap, and the last answer is kept.
- **A card for your dashboards** with everything on one panel.
- English and German, light and dark, phone and desktop. No cloud, no account, unless you ask your own AI.

It only watches and warns. It never switches anything on its own, only when you tap.

## What you need
A power meter for the tub is enough: any socket, relay or meter in Home Assistant that shows watts. If the tub itself is in Home Assistant too, for example through Balboa, Gecko or SmartTub, you also get water temperature, target and faults.

## Install
[![Open in Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=DanStasiak&repository=spawaechter&category=integration)

1. Tap the button above, or add `https://github.com/DanStasiak/spawaechter` in the Marketplace as your own repository. Install **Spawächter** and restart Home Assistant.
2. Settings, Devices & services, Add integration, **Spawächter**.
3. Open Spawächter in the sidebar and tap **Add a tub**. The costs of the last 60 days appear at once if Home Assistant has them.

## Get a message
[![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FDanStasiak%2Fspawaechter%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fspawaechter%2Fattention.yaml)

Open **Messages** at the top of the page, choose who gets them, send a test and save. The blueprint is for everything beyond that, for example a light that turns red.

## The card
```yaml
type: custom:spawaechter-card
# tub: Hot tub        # only needed with more than one tub
# title: Whirlpool
# compact: true       # one line, more only when something is wrong
# costs: false        # hide the costs
# ai: false           # hide the AI
# controls: false     # hide target temperature, heating mode and switches
# readings: false     # hide the extra sensors
# language: de
```

<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/spawaechter/main/docs/cards.webp" width="820" alt="The card at rest, heating and with a fault"></p>

## How it judges
| Warning | When |
|---|---|
| No power | the meter shows less than your limit for 15 minutes |
| Meter silent | no reading for 15 minutes, or the same old reading for more than an hour although the meter normally speaks often |
| Pump did not run | longer than your limit, 26 hours to begin with; runs under 10 minutes do not count |
| Water too cold | below your limit for 10 minutes; it stays until warmer water is seen |
| Fault | a new message of the tub, until you clear it |
| Not reached | no connection to the tub for 6 hours |

**Your own power:** the tub counts as the last device that was switched on. Only what your house does not draw from the grid at that moment counts as your own.

## Good to know
- If Home Assistant or your internet is off, nobody can warn you. Keep the frost protection of the tub itself switched on.
- When you ask the AI, the settings, costs and runs of the tub and the temperatures outside go to the AI you chose, and that service may charge for it. It only advises and can be wrong.
- It does not judge the water quality. For chlorine and pH follow the label of your product.
- Many tubs only measure the water while the pump runs. Then you see the last value and how old it is.

## The family
<p align="center"><img src="https://raw.githubusercontent.com/DanStasiak/spawaechter/main/docs/family.webp" width="820" alt="The guardians side by side"></p>

[Blattwächter](https://github.com/DanStasiak/blattwaechter), [Wasserwächter](https://github.com/DanStasiak/wasserwaechter), [Luftwächter](https://github.com/DanStasiak/luftwaechter-ha) and [Stromwächter](https://github.com/DanStasiak/stromwaechter) watch over plants, water, air and electricity. All of them work alone. Together they share one bar, one look and one language. How they talk to each other: [FAMILY.md](https://github.com/DanStasiak/wasserwaechter/blob/main/docs/FAMILY.md).

## Support
Spawächter is free. If it saves your tub one day: [buy me a coffee](https://buymeacoffee.com/dstasiak) or [use PayPal](https://paypal.biz/DanStasiak). More from me: [stasiak.net](https://www.stasiak.net).

MIT license. Fonts: Figtree and Gabarito, SIL Open Font License.
