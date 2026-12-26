# Pablo's UI mods for Civilization VII

Three mods that change the interface:

- **[Pablo's HUD Overhaul](#pablos-hud-overhaul)**: makes the main screen's
  panels smaller and adds pills with detailed tooltips to the top bar.
- **[Pablo's Top Bar and Tooltips](#pablos-top-bar-and-tooltips)**: only
  those pills and tooltips, on whatever top bar you have.
- **[Pablo's Trade Screen](#pablos-trade-screen)**: replaces the resources
  and trade screen.

Pablo's Trade Screen works with either of the others or on its own. HUD
Overhaul includes everything in Top Bar and Tooltips, so you need only one
of those two.

[Pablo's Better Yield Tooltip](https://steamcommunity.com/sharedfiles/filedetails/?id=3809254963),
in a repo of its own, breaks down a tile's yields when you hover it.

## Pablo's HUD Overhaul

[Pablo's HUD Overhaul](https://steamcommunity.com/sharedfiles/filedetails/?id=3819347599)
makes the main screen's panels smaller and sets them flush with the edges, as
in Civilization VI. It adds pills to the top bar, each with a detailed
tooltip.

**Before**

![The game's own HUD over a city](docs/images/before-full-screen.png)

**After**

![HUD Overhaul over the same city](docs/images/after-full-screen.png)

### Top bar, dock and Journal

**Before**

![The game's top bar, dock and Journal](docs/images/before-top-bar-rings-journal.png)

**After**

![HUD Overhaul's top bar, dock, World Tracker and Journal](docs/images/after-top-bar-rings-journal.png)

#### Two rows of pills

The top bar's text is smaller, and it adds these to the game's gold,
science, culture, happiness, influence and settlements:

- Celebrations, in the happiness pill
- Food
- Production
- Cities and towns, with your population, in the settlements pill
- Units: military, civilians and, in the Exploration Age, missionaries
- Happiness levels of your settlements
- Trade routes
- Resources
- Treasure convoys
- Great works
- Religion
- City-states and independents
- Relationships with the other leaders
- Wars
- Victory standings

The pills sit on one row or two. Any that do not fit wrap to another row.
Religion and treasure convoys show only when they apply. [Tooltips](#tooltips)
has what each one shows.

#### Dock and Journal on a panel

The dock's rings sit smaller and in a line under the top bar. The dock, with
its rings and screen buttons, and the Journal sit on a panel, so they stand
out from the map. The Journal scrolls when its quests do not fit, and hides
when it has none.

#### World Tracker

As in Civ VI, your current research and civic sit under the dock, with a
progress bar and the turns left. Click a row to choose the next one, or
the +/- on the heading to collapse it. You can show the World Tracker, the
dock's research and civic rings, or both.

### Leader ribbon

| Before | After |
| --- | --- |
| ![The game's leader ribbon](docs/images/before-ribbon.png) | ![HUD Overhaul's leader ribbon](docs/images/after-ribbon.png) |

The leader ribbon moves into the top right corner, as in Civ VI, smaller and
with no gaps between leaders. Your own leader stays in the corner, and each
leader you meet lines up to the left. Each leader's yields sit straight
under the portrait, with their civ's symbol below. You choose when the yields show, and how many leaders show at once.

It adds rows for combat strength, religion with its share of the world, and
in the Modern Age ideology. War support is a larger badge on the portrait's
corner.

Combat strength is worked out with the same formula as
[Drongo's Leader Ribbons](https://steamcommunity.com/sharedfiles/filedetails/?id=3734152860),
so both mods show the same value. Each unit that can
attack counts 4^(S/17), where S is its best strength.

### Minimap and turn dial

| Before | After |
| --- | --- |
| ![The game's minimap](docs/images/before-minimap.png) | ![HUD Overhaul's minimap](docs/images/after-minimap.png) |
| ![The game's turn dial](docs/images/before-action-dial.png) | ![HUD Overhaul's turn dial](docs/images/after-action-dial.png) |

The minimap and the turn dial are smaller and sit flush in the bottom
corners, as do the notifications above the dial.

### Themes and transparency

The panels can take another colour in place of Civ VII brown, such as Civ
VI blue or verdigris. You also set how much of the
map shows through the top bar, the other panels and the leader ribbon, each
on its own. Some themes look best at a lower opacity. See [Options](#options).

**Civ VI blue**

![The Civ VI blue theme](docs/images/civ6-blue-theme.png)

**Verdigris**

![The verdigris theme](docs/images/verdigris-theme.png)

### Tooltips

Hover a pill to see where its number comes from, settlement by settlement.
Click it, or press K, to see every source in its detailed tooltip. In a
detailed tooltip, click:

- **the title and values** to open the screen the pill used to open, such
  as the yields report;
- **a settlement, or any line under it,** to move the map there, or for a
  trade route, to the settlement it trades with;
- **a victory's leaders** to open its tab on the victories screen;
- **a unit** to select it and move the camera to it;
- **a group's heading**, such as Cities or a victory, to close or open it.

Each detailed tooltip is below, in the top bar's order.

#### Gold

Your treasury and gold per turn, each settlement's gold by source, and the
empire's own income and maintenance.

![The gold pill's detailed tooltip](docs/images/gold-tooltip.png)

#### Science

Science per turn and your current research with the turns left, then each
settlement's science by source.

![The science pill's detailed tooltip](docs/images/science-tooltip.png)

#### Culture

Culture per turn and your current civic with the turns left, then each
settlement's culture by source.

![The culture pill's detailed tooltip](docs/images/culture-tooltip.png)

#### Happiness and celebrations

Happiness per turn and the turns to the next celebration, or the turns left
in the one running, then each settlement's happiness by source.

![The happiness pill's detailed tooltip](docs/images/happiness-tooltip.png)

#### Influence

Your influence and influence per turn, by settlement and from the empire.

![The influence pill's detailed tooltip](docs/images/influence-tooltip.png)

#### Food

Food for your whole empire, then each settlement's food by source.

![The food pill's detailed tooltip](docs/images/food-tooltip.png)

#### Production

Production for your whole empire, then each settlement's production by
source.

![The production pill's detailed tooltip](docs/images/production-tooltip.png)

#### Settlements

The pill shows your cities and towns, each with its icon, then a slot for
each settlement the cap allows, then your population. Cities fill the slots
in blue and towns in cream. A settlement over the cap is orange, or red once
settlements start to lose happiness. Faint orange slots show how many more
you can found before that happens, with a + past five. Over the cap, the
pill turns red and shows the happiness each settlement loses, such as "(-10
each)". A civ with a limit on cities, such as Carthage, shows its cities
against that limit, "1/1", in gold once no more towns can become cities.

The tooltip gives how many more settlements you can found until the cap and
until one is unhappy. The detailed one gives each town's focus and each
settlement's growth, urban and rural population and specialists.

![The settlements pill's detailed tooltip](docs/images/settlements-tooltip.png)

#### Units

Your military units, your civilians and, in the Exploration Age, your
missionaries, including civs' unique missionaries. The compact tooltip gives
your combat strength, then your land, naval and air units, your civilians
and your missionaries by kind. The detailed one lists each unit with the
settlement it is in, its health, moves and strength, and each commander's
army slots, in yellow while some are open. An arrow shows the units in an
army. Trade ships and caravans are left out, as they take no orders.

![The units pill's detailed tooltip](docs/images/units-tooltip.png)

#### Happiness levels

How many of your settlements are ecstatic, joyous, happy, unhappy and
angry, with their names in the tooltip.

![The happiness levels pill's detailed tooltip](docs/images/happiness-levels-tooltip.png)

#### Trade routes

Routes in use against the limit with every leader and city-state you have
met, as Civ VI showed them. The tooltip lists each route with the resources
it brings, each leader's and city-state's routes, and the settlements you
could trade with now, or why you cannot.

![The trade routes pill's detailed tooltip](docs/images/trade-routes-tooltip.png)

#### Resources

How many empire, city and bonus resources you hold, and treasure and
factory ones when you have any. Treasure is split into the homeland ones and
the Distant Lands ones, which make convoys. The tooltip lists each one,
where it is assigned and what it does.

![The resources pill's detailed tooltip](docs/images/resources-tooltip.png)

#### Treasure convoys

In the Exploration Age, the turns to your next convoy. The tooltip gives
what your convoys bring home in gold and GDP, and each settlement that makes
them, with a bar to its next one. The detailed one adds each settlement's
treasure resources, grey while unimproved, and the settlements whose
treasure resources make no convoys, with why.

![The treasure convoys pill's detailed tooltip](docs/images/treasure-convoys-tooltip.png)

#### Great works

How many great works you have against your slots for them, "7/3". The
tooltip lists where each one is displayed, what it yields and which are in
storage.

![The great works pill's detailed tooltip](docs/images/great-works-tooltip.png)

#### Religion

In the Exploration Age, and later if you founded one, the share of the
world's settlements following your religion. The tooltip lists your
beliefs, each of your settlements' urban and rural people and their
religion, and every religion's share of the world.

![The religion pill's detailed tooltip](docs/images/religion-tooltip.png)

#### City-states

How many city-states you are suzerain of. The tooltip lists your
city-states and their bonuses, and the independents you are befriending,
with your progress. Each one is marked Homelands or Distant Lands, which
bonuses such as Tonga's depend on.

#### Relationships

How many leaders stand with you at each level, from allied to hostile. The
tooltip shows the number behind each relationship, and the detailed tooltip
shows what made it.

#### Wars

How many leaders you are at war with. The tooltip shows each war with its
war support, as the diplomacy screen does.

#### Diplomacy panel

Clicking the city-states, relationships or wars pill opens a larger window,
with a tab for each of them.

#### Victory standings

Your place in the military, cultural, economic and scientific victories.
The tooltip gives each one's leaders and points, and who is close to
winning.

![The victory standings pill's detailed tooltip](docs/images/victories-tooltip.png)

### Options

All in **Options > Add-ons**. Sizes and opacities apply when you press
Confirm.

- **Pablo's HUD Overhaul**:
  - **Enable HUD Overhaul**: turn it off to see the game's own HUD.
  - **Theme**: the colour of the panels.
  - **Top bar opacity** and **Panel opacity**: how much of the map shows
    through.
- **Pablo's HUD Overhaul: Size and layout**: a switch and a size for each
  part. Turn a part off to use the game's version.
  - **Top bar size**
  - **Detailed tooltips**, with **Tooltip size**
  - **Rings and World Tracker**, with **World Tracker**: show it, the dock's
    research and civic rings, or both.
  - **Leader ribbon**, with its opacity, **Leader ribbon yields** (when they
    show), **Leaders on the ribbon** (8, 12 or as many as fit) and **With
    Drongo's Leader Ribbons**.
  - **Minimap**, up to 250%, with a size for its buttons and menus.
  - **Turn dial and notifications**
- **Pablo's HUD Overhaul: Top bar**: one or two rows, and each pill on or
  off.

### Compatibility

HUD Overhaul changes the top bar, the dock, the leader ribbon, the minimap
and the turn dial. Other mods that change the same parts can clash with it.
It has been played with all of these enabled at once.

Adjusted to work together:

- **[Drongo's Leader Ribbons](https://steamcommunity.com/sharedfiles/filedetails/?id=3734152860)**:
  the ribbon keeps Drongo's order, its extra rows behind the +/- button and
  its combat strength, at HUD Overhaul's size in the corner. Drongo's combat
  strength row takes the place of HUD Overhaul's, which gives the same
  value. The **With Drongo's Leader Ribbons** option picks this or HUD
  Overhaul's own ribbon with every row in one list. To use Drongo's ribbon
  unchanged, turn off **Leader ribbon**, in case an update to either mod
  clashes.
- **[Map Trix](https://steamcommunity.com/sharedfiles/filedetails/?id=3507072814)**:
  its option for coloured top bar entries gives way to HUD Overhaul's pills
  while HUD Overhaul is on.
- **[Ready or Not](https://steamcommunity.com/sharedfiles/filedetails/?id=3507454171)**:
  its policies ring sits in line with the tech and civic rings, at their
  size. Its icons for free slots and resources show as it intends.
- **[No Gradients](https://steamcommunity.com/sharedfiles/filedetails/?id=3509395646)**:
  it still removes the screen's vignette, and the top bar keeps HUD
  Overhaul's colour and opacity.
- **[Chronicles & Myths](https://steamcommunity.com/sharedfiles/filedetails/?id=3799813821)**:
  its Legacy, Glory and Mythic pills sit after HUD Overhaul's, drawn as
  pills of their own colours. Its dock button lines up with the others.
- **[My Cities Overview](https://steamcommunity.com/sharedfiles/filedetails/?id=3799474546)**:
  its dock button lines up with the others, as do other mods' buttons beside
  it.

No changes needed:

- **[Readable Happiness Icons](https://steamcommunity.com/sharedfiles/filedetails/?id=3750888105)**:
  its icons for each happiness level show in the happiness levels pill and
  its tooltip.
- **[Demographics](https://steamcommunity.com/sharedfiles/filedetails/?id=3737200066)**
  and **[Drongo's Wonder Screen](https://steamcommunity.com/sharedfiles/filedetails/?id=3734274579)**:
  their dock buttons line up with the others. Demographics has an optional
  storage repair that clears other mods' saved settings, HUD Overhaul's
  included; it runs only when you press it, and says first what it clears.
- **[Detailed Map Tacks](https://steamcommunity.com/sharedfiles/filedetails/?id=3507297712)**
  and **[REWIND: Replay Map History](https://steamcommunity.com/sharedfiles/filedetails/?id=3759409080)**:
  their minimap buttons follow the minimap's buttons and menus size.
- These change other parts of the screen:
  **[City Hall](https://steamcommunity.com/sharedfiles/filedetails/?id=3507102289)**,
  **[Pablo's Better Yield Tooltip](https://steamcommunity.com/sharedfiles/filedetails/?id=3809254963)**,
  **[Leugi's Diplomacy Icon Tweaks](https://steamcommunity.com/sharedfiles/filedetails/?id=3616394832)**,
  **[Friends and Rivals](https://steamcommunity.com/sharedfiles/filedetails/?id=3625755403)**,
  **[Flag Corps](https://steamcommunity.com/sharedfiles/filedetails/?id=3507103281)**,
  **[Resource Re-sorts](https://steamcommunity.com/sharedfiles/filedetails/?id=3507102808)**,
  **[Resource Page Warehouse Indicator](https://steamcommunity.com/sharedfiles/filedetails/?id=3649379621)**,
  **[Leonardfactory's Policy Yield Previews](https://steamcommunity.com/sharedfiles/filedetails/?id=3515801789)**,
  **[MantisMaestro's Compact Production Chooser](https://steamcommunity.com/sharedfiles/filedetails/?id=3507064673)**,
  **[Zatygold's Town Focus Info](https://steamcommunity.com/sharedfiles/filedetails/?id=3548476215)**,
  **[Drongo's Syncretism Revealer](https://steamcommunity.com/sharedfiles/filedetails/?id=3735281916)**,
  **[Discovery Lens](https://steamcommunity.com/sharedfiles/filedetails/?id=3508749073)**,
  **[Concise Specialists Lens](https://steamcommunity.com/sharedfiles/filedetails/?id=3506915277)**,
  **[More Lenses](https://steamcommunity.com/sharedfiles/filedetails/?id=3526524592)**,
  **[Improved Archaeology Lens](https://steamcommunity.com/sharedfiles/filedetails/?id=3660393011)**,
  **[Ends Movement Highlights](https://steamcommunity.com/sharedfiles/filedetails/?id=3751330962)**,
  **[Orion's Bonus Icons+](https://steamcommunity.com/sharedfiles/filedetails/?id=3610524341)**,
  **[Orion's Civilopedia+](https://steamcommunity.com/sharedfiles/filedetails/?id=3640054014)**,
  **[Mattifus's Memento Editor](https://steamcommunity.com/sharedfiles/filedetails/?id=3508036392)**
  and **[nasuellia-non-sticky-selection](https://steamcommunity.com/sharedfiles/filedetails/?id=3535775470)**.

## Pablo's Top Bar and Tooltips

[Pablo's Top Bar and Tooltips](https://steamcommunity.com/sharedfiles/filedetails/?id=3820425965)
has only the top bar's pills and their tooltips, for
players who want those without the rest of the overhaul. It adds the same
pills and detailed tooltips to whatever top bar you have, the game's own or
another mod's, and leaves the dock, the leader ribbon, the minimap and the
turn dial as they are. Its tooltips start bigger, to suit the game's own top
bar.

Its options, in **Options > Add-ons**:

- **Pablo's Top Bar and Tooltips: Size**: **Top bar size** and **Tooltip
  size**, from 75% to 150%.
- **Pablo's Top Bar and Tooltips: Pills**: **Top bar rows**, one or two, and
  each of the added pills on or off.

Pablo's HUD Overhaul includes everything in this mod. With both on, only
HUD Overhaul runs. Each keeps its own settings.

It has been played with all of these enabled at once:

- **[Chronicles & Myths](https://steamcommunity.com/sharedfiles/filedetails/?id=3799813821)**:
  its Legacy, Glory and Mythic pills sit after these, drawn as pills of
  their own colours.
- **[Map Trix](https://steamcommunity.com/sharedfiles/filedetails/?id=3507072814)**:
  its option for coloured top bar entries gives way to these pills.
- **[No Gradients](https://steamcommunity.com/sharedfiles/filedetails/?id=3509395646)**:
  it still removes the screen's vignette, and the pills sit on its top bar.
- **[Readable Happiness Icons](https://steamcommunity.com/sharedfiles/filedetails/?id=3750888105)**:
  its icons for each happiness level show in the happiness levels pill and
  its tooltip.

## Pablo's Trade Screen

[Pablo's Trade Screen](https://steamcommunity.com/sharedfiles/filedetails/?id=3862603143)
replaces the resources and trade screen. This overhauls how you can assign
resources: by resource, by settlement or via a new Focus tab. You can also
search for resources that are in your empire, are imported or could be
imported via a trade route.

### Assign tab

The Assign tab changes how you assign resources to settlements. It does away
with the glitchy click-and-drag that the in-built screen supported. Now you
assign by either settlement or resource and do the assignment via a click.
For example, click on Assign by Settlement, click on your Capital and click
on the resources on the left-hand side to assign them. Alternatively, click
on Assign by Resource, click on Pearls and then click on the settlements to
assign them to each one.

You can also manage your factories in the Modern Age. You can select a
factory and select the factory resource you want to assign to it, and it
will fill the available slots in that settlement.

### Trade Routes tab

Trade Routes is similar to the existing screen, but allows you to search for
an item. For example, if you want more of a certain factory resource, now
you can easily find who to trade with to get it.

### Empire tab

Empire is the same as the existing Empire tab, showing what empire resources
you have or have imported.

### Resources tab

Resources is a complete list of all the resources you have in your empire or
have imported via trade routes. You can also easily search for items and see
what items are at risk if you go to war with another leader.

### Focus tab

Focus is a way of auto-assigning resources to all settlements to increase
specific yields. You can select multiple yields and choose whether to only
fill open slots or clear and reassign all resources. You can also select the
recommendation from one of your advisors to benefit a particular victory
condition. You can hover over an advisor for the reasoning behind their
recommendation.

Controllers are not fully supported yet.

## Languages

English, with machine translations to French, German, Italian, Polish,
Portuguese (Brazil) and Spanish. Post corrections on GitHub as a new issue.

## Saves

The mods only change the interface. You can add them to a game in progress or
remove them without breaking the save.

## AI use

Claude Code was used to help create these mods.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

MIT. See [LICENSE](LICENSE).
