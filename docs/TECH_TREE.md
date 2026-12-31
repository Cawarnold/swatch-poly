# SwatchPoly — Complete Tech Tree Reference

> **Status:** Living design & implementation tracker. Faithful 5-branch, 25-tech tree (standard tribes only — no special tribe overrides).

## 1. Exact Cost Formula
Let $C = \text{ownedCities}$ (including $C = 0$) and $T \in \{1, 2, 3\}$ be the tech tier:

$$\text{rawCost} = 4 + T \times C$$

With **Literacy** (unlocked by `Philosophy`, 33% cost reduction rounded up):

$$\text{literacyCost} = \left\lceil \frac{2 \times \text{rawCost}}{3} \right\rceil$$

| Cities ($C$) | T1 (Base) | T1 (Literacy) | T2 (Base) | T2 (Literacy) | T3 (Base) | T3 (Literacy) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **0** | 4 | 3 | 4 | 3 | 4 | 3 |
| **1** | 5 | 4 | 6 | 4 | 7 | 5 |
| **2** | 6 | 4 | 8 | 6 | 10 | 7 |
| **3** | 7 | 5 | 10 | 7 | 13 | 9 |
| **4** | 8 | 6 | 12 | 8 | 16 | 11 |
| **5** | 9 | 6 | 14 | 10 | 19 | 13 |
| **6** | 10 | 7 | 16 | 11 | 22 | 15 |

---

## 2. Full Radial Tree Map (5 Branches × 5 Techs = 25 Techs)

```mermaid
flowchart TD
    START(("Starting Tech<br/>(Warrior)"))

    %% Branch 1: Climbing
    START --> climbing["T1: Climbing"]
    climbing --> mining["T2: Mining"]
    climbing --> meditation["T2: Meditation"]
    mining --> smithery["T3: Smithery"]
    meditation --> philosophy["T3: Philosophy"]

    %% Branch 2: Riding
    START --> riding["T1: Riding"]
    riding --> roads["T2: Roads"]
    riding --> free_spirit["T2: Free Spirit"]
    roads --> trade["T3: Trade"]
    free_spirit --> chivalry["T3: Chivalry"]

    %% Branch 3: Hunting
    START --> hunting["T1: Hunting"]
    hunting --> archery["T2: Archery"]
    hunting --> forestry["T2: Forestry"]
    archery --> spiritualism["T3: Spiritualism"]
    forestry --> mathematics["T3: Mathematics"]

    %% Branch 4: Organization
    START --> organization["T1: Organization"]
    organization --> farming["T2: Farming"]
    organization --> strategy["T2: Strategy"]
    farming --> construction["T3: Construction"]
    strategy --> diplomacy["T3: Diplomacy"]

    %% Branch 5: Fishing
    START --> fishing["T1: Fishing"]
    fishing --> sailing["T2: Sailing"]
    fishing --> ramming["T2: Ramming"]
    sailing --> navigation["T3: Navigation"]
    ramming --> aquatism["T3: Aquatism"]
```

---

## 3. Branch-by-Branch Breakdown & Implementation Status

Legend:
- `[x]` Implemented in final slot
- `[~]` Implemented, needs tier/prereq or detail adjustment once full tree is wired
- `[ ]` Not yet implemented

### Branch 1 — Climbing (Mountains, Metal & Wisdom)
| Tier | Tech | Prereq | Status | Exact Unlocks |
| :---: | :--- | :--- | :---: | :--- |
| **1** | **Climbing** | — | `[x]` | Movement & defense bonus (`1.5×`) in mountains, 5×5 peak vision, **reveals Metal Ore**. |
| **2** | **Mining** | Climbing | `[x]` | **Mine** (`5 ★ → +2 Pop` on Mountain Metal Ore). |
| **3** | **Smithery** | Mining | `[x]` | **Forge** (`5 ★`, `+2 Pop` per adjacent Mine) + **Swordsman** (`5 ★`, HP 15, ATK 3, DEF 3). |
| **2** | **Meditation** | Climbing | `[x]` | **Mountain Temple** (`20 ★ → +1 Pop`), `+2 HP` Recover bonus, **Altar of Peace** (Pacifist task). |
| **3** | **Philosophy** | Meditation | `[x]` | **Literacy** (`Math.ceil(rawCost * 2 / 3)`), **Mind Bender** (`5 ★`, heal/convert/detect), **Tower of Wisdom** (Genius task). |

### Branch 2 — Riding (Mobility, Roads & Chivalry)
| Tier | Tech | Prereq | Status | Exact Unlocks |
| :---: | :--- | :--- | :---: | :--- |
| **1** | **Riding** | — | `[x]` | **Rider** (`3 ★`, HP 10, ATK 2, DEF 1, MOV 2). |
| **2** | **Roads** | Riding | `[x]` | **Roads** (`2 ★`, halves land movement cost between road/city tiles), **Grand Bazaar** (Network task). |
| **3** | **Trade** | Roads | `[x]` | **Market** (`5 ★`, `+1 ★/turn` per adjacent Forge, Sawmill, Windmill, or Port), **Emperor's Tomb** (Wealth task). |
| **2** | **Free Spirit** | Riding | `[x]` | **Temple** (`20 ★ → +1 Pop`), **Disband** ability (50% Star refund). |
| **3** | **Chivalry** | Free Spirit | `[x]` | **Knight** (`8 ★`, HP 10, ATK 3.5, DEF 1, MOV 3, **Persist** chain-kills), **Destroy** ability. |

### Branch 3 — Hunting (Forests, Archers & Siege)
| Tier | Tech | Prereq | Status | Exact Unlocks |
| :---: | :--- | :--- | :---: | :--- |
| **1** | **Hunting** | — | `[x]` | **Hunting** (Wild Game in forests: `2 ★ → +1 Pop`). *(Starting tech for Player 2.)* |
| **2** | **Archery** | Hunting | `[x]` | **Archer** (`3 ★`, HP 10, ATK 2, DEF 1, RNG 2), **1.5× defense bonus in forest**. |
| **3** | **Spiritualism** | Archery | `[x]` | **Forest Temple**, **Grow Forest** (`5 ★` on plains). |
| **2** | **Forestry** | Hunting | `[x]` | **Lumber Hut** (`2 ★ → +1 Pop` in forests), **Clear Forest** (`+1 ★`). |
| **3** | **Mathematics** | Forestry | `[x]` | **Catapult** (`8 ★`, HP 10, ATK 4, DEF 0, RNG 3), **Sawmill** (`5 ★`, `+1 Pop` per adjacent Lumber Hut). |

### Branch 4 — Organization (Farms, Defense & Diplomacy)
| Tier | Tech | Prereq | Status | Exact Unlocks |
| :---: | :--- | :--- | :---: | :--- |
| **1** | **Organization** | — | `[x]` | **Harvest Fruit** (`2 ★ → +1 Pop`), **reveals Crops**. *(Starting tech for Player 1.)* |
| **2** | **Farming** | Organization | `[x]` | **Farm** (`5 ★ → +2 Pop` on Crops). |
| **3** | **Construction** | Farming | `[x]` | **Windmill** (`5 ★`, `+1 Pop` per adjacent Farm), **Burn Forest** (`5 ★` → plains with Crops). |
| **2** | **Strategy** | Organization | `[x]` | **Defender** (`3 ★`, HP 15, ATK 1, DEF 3) *(Peace Treaty pending)*. |
| **3** | **Diplomacy** | Strategy | `[x]` | **Cloak** (`8 ★`, `Hide`, `Creep`, `Scout`, `Infiltrate` enemy cities → `Dagger` & `Pirate` rebels; embarks into `Dinghy`) *(Embassy & Peace Treaties optional future)*. |

### Branch 5 — Fishing (Sea, Ports & Naval Warfare)
| Tier | Tech | Prereq | Status | Exact Unlocks |
| :---: | :--- | :--- | :---: | :--- |
| **1** | **Fishing** | — | `[x]` | **Catch Fish** (`2 ★ → +1 Pop`), **Port** (`7 ★ → +1 Pop`, sea connections up to 5 shallow water tiles), **Raft** embarkation (`Juggernaut` for Giants). |
| **2** | **Sailing** | Fishing | `[x]` | **Scout** ship (`5 ★` upgrade, RNG 2, radius-2 vision), deep **Ocean** movement, **reveals Starfish**. |
| **3** | **Navigation** | Sailing | `[x]` | **Bomber** ship (`15 ★` upgrade, RNG 3, **Splash** + **Stiff**) & **Starfish Harvesting** (`+10 ★` on entry). |
| **2** | **Ramming** | Fishing | `[x]` | **Rammer** melee warship (`5 ★` upgrade, ATK 3, DEF 3, MOV 3, Dash). |
| **3** | **Aquatism** | Ramming | `[x]` | **Water Temple** (water & ocean), **1.5× defense bonus on water & ocean tiles**. |

---

## 4. Phased Implementation Plan
1. **Phase A — Full 25-Tech Tree Skeleton & Core Land Economy:**
   - Restructure `TECH_TREE` and the radial `TechTreeModal` to display all 25 techs across the 5 branches cleanly (with zoom/spacious layout).
   - Wire `Organization` (Fruit + reveal Crop), `Hunting` (Wild Game), `Climbing` (reveal Metal Ore), `Mining` (Mine), `Farming` (Crop + Farm), `Forestry` (Lumber Hut + Clear Forest), `Roads`, `Free Spirit` (Disband), `Archery` (forest defense bonus), `Strategy` (Defender), `Smithery` (Swordsman + Forge), `Mathematics` (Catapult + Sawmill), `Construction` (Windmill + Burn Forest), `Chivalry` (Knight + Destroy), `Spiritualism` (Grow Forest), `Trade` (Market), and `Philosophy` (Mind Bender + Literacy).
   - Give each player a starting Tier-1 tech (or tribe choice) so Turn 1 economy kicks off smoothly.
2. **Phase B — Naval System (Branch 5):**
   - Split shallow `water` vs deep `ocean`, add `Fish` & `Starfish`, buildable `Port`s, embarkation into `Raft`s, upgrades to `Scout` (`Sailing`), `Rammer` (`Ramming`), `Bomber` (`Navigation`), and water defense (`Aquatism`).
3. **Phase C — Temples, Tasks & Diplomacy:**
   - Add Temples (score/Perfection mode), Monuments/Tasks (Altar of Peace, Grand Bazaar, Emperor's Tomb, Tower of Wisdom), and `Diplomacy` (`Cloak`, `Embassy`, Peace Treaties).
