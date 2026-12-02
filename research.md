# Research notes: Bangkok plot → buildable envelope

Started at hour 0 (about 6 minutes in at the time of writing). Every rule below has a source and a confidence level. **V** means verified in a primary or translated legal text. **S** means a single secondary source. **C** means corroborated by two or more secondary sources.

## Which plan is in force (as of 2 Dec 2026)

- The **Bangkok Comprehensive Plan B.E. 2556 (2013)** is still in force.
- The 4th revision is a draft. Its 90-day public petition window ran from Aug to 9 Nov 2026 and drew about 5,000 petitions. Enactment is expected sometime in mid-to-late 2027, and sources disagree on when. (C)
  - Sources: [Nation, petitions](https://www.nationthailand.com/business/property/40073336), [Wikipedia](https://en.wikipedia.org/wiki/Bangkok_Comprehensive_Plan), [Thaiger](https://thethaiger.com/news/bangkok/bangkoks-new-city-plan-expected-by-2027-amid-zoning-changes)
- Trap: news articles quote draft numbers (for example, Y.10 FAR 5.5, P.5 FAR 7) next to current ones. These must not be mixed.

## Zoning plan (2013): FAR and OSR by zone

Definitions:
- FAR = total floor area ÷ plot area.
- OSR = open space ÷ total floor area, as a percentage. **Its base is the floor area, not the plot.**
- At least 50% of the OSR area must be permeable and planted ([Posttoday](https://www.posttoday.com/politics/225562)).

| Zone | FAR | OSR | Conf. |
|---|---|---|---|
| ย.8 (Y.8) | 6 | 5% | S |
| ย.9 (Y.9) | 7 | 4.5% | C for FAR ("ย.9/ย.10 Sukhumvit FAR 7 and 8"), S for OSR |
| **ย.10 (Y.10)** | **8** | **4%** | C for FAR, S for OSR |
| พ.1–พ.4 | 5–8 | 6–4% | S |
| พ.5 | not found for 2013 (FAR 5–10 band) | not found | — |

Main source: [thaipropertymentor](https://thaipropertymentor.com/archives/36461), which quotes current values while discussing the draft. The FAR bands are cross-checked against [Anderson](https://www.andersonlandspecialist.com/guide/bangkok-zoning-colors).

The official BMA summary PDF (webportal.bangkok.go.th, 06_cpd56.pdf) is blocked by Cloudflare from here. The 3d-cpd.bangkok.go.th PDF reset the connection. **Values still need checking against the gazette.**

FAR bonus:
- Up to **+20%** for low-income housing, energy-efficient building, or rainwater retention ([Posttoday](https://www.posttoday.com/politics/225562), [Bangkok Post 2013](https://www.bangkokpost.com/thailand/special-reports/2740364)). (C)
- The values and conditions for each zone were not found.

Road-reserve gating in the zoning plan:
- The 2013 plan changed the tiers from 10/16/30 m to 12/16/30 m, but kept **10 m for อาคารอยู่อาศัยรวม** (residential buildings for multiple households) ([Posttoday](https://www.posttoday.com/politics/225562)). (S)
- The exact size-by-road matrix for ย.10 was not found.

## Building Control Act ministerial regulations (national)

Source: English translation of the MRs, from iibh.org (Thai_02_MRs.pdf), read locally. It is an older translation (around 2007) that includes the MR50 amendments. **V (translation)**

**MR 33, which applies to high-rise (≥23 m) or extra-large (≥10,000 m²) buildings**

A condo of any real size is one of these.
- **Cl.2:** A plot side of at least **12 m** must adjoin a public road of at least **10 m**, and that road must run continuously to another road of at least 10 m. If the total floor area is over **30,000 m²**, the road must be at least **18 m**. The 12 m strip must stay vacant for fire engines.
- **Cl.3:** A fire-engine road at least **6 m** wide, with nothing covering it, must run **all round the building**. It may sit inside the road setback.
- **Cl.4:** The outermost part of the building, above or below ground, must be at least **6 m** from other people's land and from the public road. Foundations are excluded.
- **Cl.5:** FAR may not exceed **10:1** (the zoning plan is usually stricter).
- **Cl.6:** Residential buildings need at least **30% of the plot** as vacant land. Commercial buildings need at least 10%.

**MR 55, which applies to all buildings**
- **Cl.33:** Residential buildings need open space of at least 30% of the **largest floor area**. This is superseded by MR 33 Cl.6 for high-rise buildings.
- **Cl.41:** Road setback for buildings over 2 storeys or 8 m:
  - road < 10 m: **6 m from the road centre line**
  - road 10–20 m: **1/10 of the road width**, measured from the road boundary
  - road ≥ 20 m: **2 m** from the road boundary
- **Cl.44:** The height at any point may be at most **2 × the horizontal distance** from that point to the **opposite boundary of the nearest public road**. Height is measured from road or ground level to the highest point. This makes a **sloping plane**, not a flat cap.
- **Cl.45 / 46:** When a plot lies between two roads, or on a corner, the wider road governs. This applies when the roads are at most 60 m apart and the building's width along the wider road is at most 60 m.
- **Cl.48:** Buildings on the same plot must be 4 m apart (height ≤ 9 m) or 6 m apart (9–23 m).
- **Cl.50:** Walls with openings must be 2 m from the boundary (height ≤ 9 m) or 3 m (9–23 m). For high-rise, MR 33 Cl.4 (6 m) governs.

## Corrections caught during research

- An early web-search summary said MR 55 requires a 6 m setback on all sides. That is wrong: the 6 m all-round rule is **MR 33 Cl.4**, and only for high-rise or extra-large buildings. MR 55 Cl.50 gives 2 m or 3 m.
- Open space has three different bases, and they must not be confused:
  - zoning OSR: percentage of **floor area**
  - MR 33: percentage of **plot**
  - MR 55: percentage of the **largest floor**
- Claude's prior recall of the 2013 table differed from the source for the lower ย zones (for example, ย.3, ย.5 and ย.6). The source values were used, and recall was not trusted.
- Searches surfaced other candidates' public repos for this same assignment. They were deliberately not opened.

## Open unknowns (each gets a call in DECISIONS.md)
1. Gazette check of the ย.10 FAR and OSR values.
2. The ย.10 use matrix for condos (size tier vs road width).
3. An official GIS boundary for ย.10.
4. Whether any MR amendment since around 2007 changes Cl.41, Cl.44 or MR 33 Cl.4.
5. Parking requirements (MR 7). They don't shape the envelope but do shape the designs.

---

## Update, hour 0.2 (11 min, per time_left): primary sources obtained

The 2013 plan's **Royal Gazette text** (เล่ม 130 ตอนที่ 41 ก, 16 May 2556) is mirrored by the Association of Siamese Architects at download.asa.or.th/03media/04law/cpa/mr56-bma.pdf. The **BMA Building Control Ordinance 2544** is mirrored at download.asa.or.th/03media/04law/cba/bb/bb44-03.pdf. Both were extracted locally with pypdf. The values below are now **V (primary)**.

### Gazette, 2013 plan
- **Cl.4, definitions:**
  - FAR = total floor area of every storey of every building ÷ plot area used for the building.
  - OSR = uncovered open space on the plot ÷ total floor area of every storey of every building.
  - The plan does **not** define "floor area" itself, so the Building Control Act applies (see the floor-area note below).
- **Cl.17, ย.10:**
  - (1) **FAR ≤ 8:1**
  - (2) **OSR ≥ 4%**, and never below the Building Control Act's minimum uncovered open space. **At least 50% of that open space must be permeable and planted.**
  - Both caps hold across later plot subdivisions.
  - Prohibited uses with road-reserve exceptions:
    - Hotels over 80 rooms: allowed only on a road reserve of at least 12 m, or within 500 m of a rail station.
    - Offices over 10,000 m²: same condition (12 m, or 500 m from a station).
    - Commerce of 5,000–10,000 m²: 12 m road reserve, or 500 m from a station.
    - Commerce over 10,000 m²: 16 m road reserve, or 500 m from a station.
  - **Residential buildings (อาคารอยู่อาศัยรวม) are not restricted by size or road width in ย.10.** The size-by-road gates appear only in ย.1 to ย.7: over 1,000, 2,000 or 10,000 m² unless the road condition is met.
- **Cl.51–57, FAR bonuses:**
  - 52: low-income or below-market housing, +≤20%, with added floor area at most 4× the affordable area.
  - 53: public open space in ย.8–10 and พ.2–5, **for public buildings only**, +≤20%, at most 5× the open space provided. The legally required open space doesn't count toward this.
  - 54: public parking within 500 m of listed stations, for public buildings, +≤20%, at most 30 m² per added parking space. The added parking is exempt from FAR and OSR.
  - 55: rainwater retention, at least 1 m³ per 50 m² of plot, +5%, rising proportionally to at most 20%.
  - 56: certified energy-efficient building, levels 1–4 → +5 / 10 / 15 / 20%.
  - **57: all bonuses combined are capped at +20%.**

### BMA Building Control Ordinance 2544 (applies in Bangkok)
- **Cl.49:** Height at any point ≤ **2 × the horizontal distance** to the **opposite line of the nearest public road**. Exception: within 100 m of a road at least 80 m wide, with an access way of at least 12 m, the widest road counts.
- **Cl.50:** Road setbacks. The bands are identical to MR 55 Cl.41.
  - road < 6 m: 3 m from the road centre line
  - Buildings over 2 storeys or 8 m, large buildings, commercial buildings, etc.:
    - road < 10 m: **6 m from the centre line**
    - road 10–20 m: **≥ 1/10 of the road width** from the road boundary
    - road > 20 m: **2 m** from the road boundary
  - Exempt: residential buildings of at most 3 storeys or 10 m **and** at most 1,000 m².
- **Cl.51:** Corner plots where the roads are 3–8 m wide and the corner angle is under 135°: chamfer the fence by at least 4 m.
- **Cl.52(1):** Residential buildings need open space of **≥ 30% of the plot area** (MR 55 Cl.33 instead says 30% of the largest floor). **Cl.52(2):** Non-residential buildings need ≥ 10%.
- **Cl.52(6):** Buildings over 2 storeys or 8 m need a **front open space ≥ 6 m deep, or ≥ 12 m if over 3 storeys**. It must run continuously for **≥ 1/6 of the building's outer perimeter** and connect to an internal road **≥ 6 m wide** leading out to the public way. A passage under the building needs a clear height of at least 5 m.
- **Cl.53:** A building that sits on the public road and has no Cl.52(6) space needs a road-side face longer than **1/8 of its perimeter**, within 20 m of the road.
- **Cl.54:** Openings, doors, windows and balcony edges must be **2 m** from a private boundary (up to the 2nd storey, or up to 9 m) and **3 m** (3rd storey and up, or over 9 m).
- **Cl.55:** Clear space all round the building: **1 m** (height ≤ 15 m) or **2 m** (height > 15 m).

### Floor area for FAR (what counts)
- The gazette defines FAR as "every storey of every building", and the Building Control Act's "floor" includes porches and balconies.
- Gazette Cl.54 explicitly **exempts** bonus public parking from FAR. That only makes sense if **parking normally counts**.
- Our model therefore uses: **gross floor area of every storey above ground, including parking and balconies**. Basements are counted as well, which is the conservative choice.

### Second source for "ย.10 open space 4%"
- No longer needed: the gazette's Cl.17(2) says "ร้อยละสี่" (four percent) verbatim. The secondary source (thaipropertymentor) matches it.
