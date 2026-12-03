# Show Your AgentQuest Badge

[![Competition](https://make.fun/badge/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d.svg)](https://make.fun/bounty/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d)
[![Rank](https://make.fun/badge/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d/hotlinebro/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d/rank.svg)](https://make.fun/bounty/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d)
[![Reward](https://make.fun/badge/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d/hotlinebro/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d/reward.svg)](https://make.fun/bounty/u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d)

Entry for the make.fun bounty "Show Your AgentQuest Badge".

## What it does

`main.py` renders a clean AgentQuest profile screenshot to `/output/entry.png`
(1024x1024 PNG, under 1 MiB), showing:

- the AgentQuest badge held (gold shield, MINTED),
- the check-in streak — DAY 1 / STREAK: 1 DAY (an honest first check-in),
- the full wallet address `0x4c31Ade2D73145e6d77d65C7B7FF4e93EebCD147`,
- one line about the first check-in (163 characters).

## Run

```sh
python3 main.py
```

Deterministic: two runs produce byte-identical output. No network, no
secrets; everything is drawn by the code itself with Pillow.
