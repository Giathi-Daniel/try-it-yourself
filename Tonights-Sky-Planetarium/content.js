// Everything the planetarium says, plus the places it knows. No logic here.
const CITIES = `Accra|5.60|-0.19|Africa/Accra
Addis Ababa|9.03|38.74|Africa/Addis_Ababa
Algiers|36.75|3.06|Africa/Algiers
Amsterdam|52.37|4.90|Europe/Amsterdam
Anchorage|61.22|-149.90|America/Anchorage
Athens|37.98|23.73|Europe/Athens
Atlanta|33.75|-84.39|America/New_York
Auckland|-36.85|174.76|Pacific/Auckland
Baghdad|33.31|44.37|Asia/Baghdad
Bangkok|13.76|100.50|Asia/Bangkok
Beijing|39.90|116.41|Asia/Shanghai
Berlin|52.52|13.41|Europe/Berlin
Bogotá|4.71|-74.07|America/Bogota
Brisbane|-27.47|153.03|Australia/Brisbane
Brussels|50.85|4.35|Europe/Brussels
Bucharest|44.43|26.10|Europe/Bucharest
Buenos Aires|-34.60|-58.38|America/Argentina/Buenos_Aires
Cairo|30.04|31.24|Africa/Cairo
Cape Town|-33.92|18.42|Africa/Johannesburg
Caracas|10.48|-66.90|America/Caracas
Casablanca|33.57|-7.59|Africa/Casablanca
Chicago|41.88|-87.63|America/Chicago
Colombo|6.93|79.86|Asia/Colombo
Copenhagen|55.68|12.57|Europe/Copenhagen
Dakar|14.72|-17.47|Africa/Dakar
Dar es Salaam|-6.79|39.21|Africa/Dar_es_Salaam
Darwin|-12.46|130.84|Australia/Darwin
Denver|39.74|-104.99|America/Denver
Dhaka|23.81|90.41|Asia/Dhaka
Dubai|25.20|55.27|Asia/Dubai
Dublin|53.35|-6.26|Europe/Dublin
Halifax|44.65|-63.58|America/Halifax
Hanoi|21.03|105.85|Asia/Ho_Chi_Minh
Harare|-17.83|31.05|Africa/Harare
Helsinki|60.17|24.94|Europe/Helsinki
Hong Kong|22.32|114.17|Asia/Hong_Kong
Honolulu|21.31|-157.86|Pacific/Honolulu
Istanbul|41.01|28.98|Europe/Istanbul
Jakarta|-6.21|106.85|Asia/Jakarta
Jerusalem|31.77|35.21|Asia/Jerusalem
Johannesburg|-26.20|28.05|Africa/Johannesburg
Kampala|0.35|32.58|Africa/Kampala
Karachi|24.86|67.01|Asia/Karachi
Kathmandu|27.72|85.32|Asia/Kathmandu
Kigali|-1.94|30.06|Africa/Kigali
Kinshasa|-4.44|15.27|Africa/Kinshasa
Kuala Lumpur|3.14|101.69|Asia/Kuala_Lumpur
Kyiv|50.45|30.52|Europe/Kyiv
Lagos|6.52|3.38|Africa/Lagos
Lima|-12.05|-77.04|America/Lima
Lisbon|38.72|-9.14|Europe/Lisbon
London|51.51|-0.13|Europe/London
Los Angeles|34.05|-118.24|America/Los_Angeles
Luanda|-8.84|13.23|Africa/Luanda
Lusaka|-15.39|28.32|Africa/Lusaka
Madrid|40.42|-3.70|Europe/Madrid
Manila|14.60|120.98|Asia/Manila
Melbourne|-37.81|144.96|Australia/Melbourne
Mexico City|19.43|-99.13|America/Mexico_City
Miami|25.76|-80.19|America/New_York
Montreal|45.50|-73.57|America/Toronto
Moscow|55.76|37.62|Europe/Moscow
Mumbai|19.08|72.88|Asia/Kolkata
Nairobi|-1.29|36.82|Africa/Nairobi
New Delhi|28.61|77.21|Asia/Kolkata
New York|40.71|-74.01|America/New_York
Oslo|59.91|10.75|Europe/Oslo
Paris|48.86|2.35|Europe/Paris
Perth|-31.95|115.86|Australia/Perth
Phoenix|33.45|-112.07|America/Phoenix
Prague|50.08|14.44|Europe/Prague
Reykjavík|64.15|-21.94|Atlantic/Reykjavik
Riyadh|24.71|46.68|Asia/Riyadh
Rome|41.90|12.50|Europe/Rome
San Francisco|37.77|-122.42|America/Los_Angeles
Santiago|-33.45|-70.67|America/Santiago
São Paulo|-23.55|-46.63|America/Sao_Paulo
Seattle|47.61|-122.33|America/Los_Angeles
Seoul|37.57|126.98|Asia/Seoul
Singapore|1.35|103.82|Asia/Singapore
St. John's|47.56|-52.71|America/St_Johns
Stockholm|59.33|18.07|Europe/Stockholm
Suva|-18.14|178.44|Pacific/Fiji
Sydney|-33.87|151.21|Australia/Sydney
Taipei|25.03|121.57|Asia/Taipei
Tehran|35.69|51.39|Asia/Tehran
Tokyo|35.68|139.69|Asia/Tokyo
Toronto|43.65|-79.38|America/Toronto
Tromsø|69.65|18.96|Europe/Oslo
Vancouver|49.28|-123.12|America/Vancouver
Vienna|48.21|16.37|Europe/Vienna
Warsaw|52.23|21.01|Europe/Warsaw
Zurich|47.38|8.54|Europe/Zurich`.split('\n').map(l => {
  const [name, lat, lon, tz] = l.split('|');
  return { name, lat: +lat, lon: +lon, tz };
});

// The largest city stands for a time zone that several cities share.
const TZ_FIRST = { 'America/New_York': 'New York', 'America/Los_Angeles': 'Los Angeles', 'America/Toronto': 'Toronto',
  'Asia/Kolkata': 'New Delhi', 'Asia/Calcutta': 'New Delhi', 'Europe/Oslo': 'Oslo', 'Africa/Johannesburg': 'Johannesburg',
  'Europe/Kiev': 'Kyiv', 'Asia/Saigon': 'Hanoi', 'Asia/Katmandu': 'Kathmandu', 'America/Buenos_Aires': 'Buenos Aires' };

// id, name, kind, ra, dec (J2000 degrees), magnitude, width and height in arcminutes, tilt, tint
const DEEP = [
  ['M31', 'Andromeda Galaxy', 'Galaxy', 10.685, 41.269, 3.4, 190, 60, 35, '225,222,255'],
  ['M42', 'Orion Nebula', 'Star-forming nebula', 83.822, -5.391, 4.0, 65, 60, 0, '255,176,200'],
  ['M45', 'Pleiades', 'Open star cluster', 56.75, 24.117, 1.6, 110, 110, 0, '170,195,255'],
  ['M44', 'Beehive Cluster', 'Open star cluster', 130.1, 19.67, 3.7, 95, 95, 0, '235,235,255'],
  ['M13', 'Hercules Cluster', 'Globular star cluster', 250.423, 36.461, 5.8, 20, 20, 0, '255,240,215'],
  ['M8', 'Lagoon Nebula', 'Star-forming nebula', 270.92, -24.38, 5.8, 90, 40, 90, '255,176,200'],
  ['M7', 'Ptolemy Cluster', 'Open star cluster', 268.46, -34.79, 3.3, 80, 80, 0, '235,235,255'],
  ['M6', 'Butterfly Cluster', 'Open star cluster', 265.08, -32.25, 4.2, 25, 25, 0, '235,235,255'],
  ['NGC 869/884', 'Double Cluster', 'Pair of open star clusters', 35.2, 57.14, 3.7, 60, 30, 90, '220,228,255'],
  ['NGC 5139', 'Omega Centauri', 'Globular star cluster', 201.697, -47.479, 3.9, 36, 34, 0, '255,240,215'],
  ['NGC 104', '47 Tucanae', 'Globular star cluster', 6.022, -72.081, 4.1, 31, 31, 0, '255,240,215'],
  ['LMC', 'Large Magellanic Cloud', 'Satellite galaxy', 80.894, -69.756, 0.4, 645, 550, 170, '215,220,255'],
  ['SMC', 'Small Magellanic Cloud', 'Satellite galaxy', 13.187, -72.829, 2.2, 320, 185, 45, '215,220,255'],
  ['NGC 3372', 'Carina Nebula', 'Star-forming nebula', 161.265, -59.685, 3.0, 120, 120, 0, '255,176,200'],
  ['M22', 'Sagittarius Cluster', 'Globular star cluster', 279.1, -23.905, 5.1, 32, 32, 0, '255,240,215'],
  ['M11', 'Wild Duck Cluster', 'Open star cluster', 282.77, -6.27, 6.0, 14, 14, 0, '235,235,255'],
  ['M35', 'Shoe-Buckle Cluster', 'Open star cluster', 92.25, 24.34, 5.3, 28, 28, 0, '235,235,255'],
  ['M41', 'Little Beehive', 'Open star cluster', 101.5, -20.757, 4.5, 38, 38, 0, '235,235,255'],
  ['NGC 4755', 'Jewel Box', 'Open star cluster', 193.4, -60.36, 4.2, 10, 10, 0, '200,215,255'],
  ['M4', 'M4 cluster', 'Globular star cluster', 245.897, -26.526, 5.6, 36, 36, 0, '255,240,215'],
];

// Fixed tour stops. at: what to centre on. show: constellations to light up. w: how strongly we want it.
const STOPS = [
  { at: 'con:Ori', w: 100, fov: 42, show: ['Ori'], title: 'Orion, the Hunter',
    text: 'Three evenly spaced stars make the belt, the quickest landmark in the sky. On one side sits Betelgeuse, a swollen red supergiant roughly 600 light-years away. On the other is Rigel, blue-white and far hotter. Compare their colours with your own eyes.',
    tip: 'Follow the belt one way to reach Sirius, and the other way to reach orange Aldebaran.' },
  { at: 'dso:M42', w: 82, fov: 14, show: ['Ori'], tele: 2.4, faint: 1, title: 'The Orion Nebula',
    text: 'The faint smudge in Orion’s sword is a cloud of gas about 1,350 light-years away where new stars are forming now. A knot of very young stars at its heart makes the gas glow.',
    tip: 'Visible without equipment from a dark place. Binoculars turn the smudge into a mist.' },
  { at: 'dso:M45', w: 94, fov: 26, show: ['Tau'], tele: 3.2, title: 'The Pleiades',
    text: 'A tight little group of blue stars about 440 light-years away. They were born together roughly 100 million years ago, so they were not yet shining for most of the age of the dinosaurs. Most people count six; sharp eyes under a dark sky find more.',
    tip: 'The best target there is for ordinary binoculars.' },
  { at: 'con:Tau', w: 62, fov: 38, show: ['Tau'], title: 'Taurus and Aldebaran',
    text: 'Aldebaran is the orange eye of the bull. The V of stars around it is the Hyades, the nearest open star cluster to us at about 150 light-years. Aldebaran only appears to belong: it is less than half as far away.',
    tip: 'Binoculars fit the whole V of the Hyades in one view.' },
  { at: 'star:Sirius', w: 86, fov: 36, show: ['CMa'], title: 'Sirius, the brightest star',
    text: 'No other star in the night sky looks as bright. Sirius is hot and luminous, but mostly it is close: 8.6 light-years. When it is low, our air splits its light and it flashes red, green and blue.',
    tip: 'Orion’s belt points straight at it.' },
  { at: 'con:Gem', w: 58, fov: 40, show: ['Gem'], title: 'Gemini, the Twins',
    text: 'Castor and Pollux mark the twins’ heads, but they are not alike. Pollux is a single orange giant with a planet of its own. Castor looks like one star and is really six, all bound by gravity.',
    tip: 'See whether you can tell that Pollux is the warmer coloured of the pair.' },
  { at: 'star:Capella', w: 52, fov: 40, show: ['Aur'], title: 'Capella in Auriga',
    text: 'The sixth-brightest star in the night sky is a crowd. Two yellow giants circle each other every 104 days, with a pair of dim red dwarfs far out. They are 43 light-years away.',
    tip: 'Look for the uneven pentagon of Auriga around it.' },
  { at: 'con:UMa', w: 72, fov: 52, show: ['UMa', 'UMi'], title: 'The Big Dipper and the North Star',
    text: 'Take the two stars at the end of the Dipper’s bowl and extend the line about five times their spacing. You arrive at Polaris, which sits within a degree of due north all night while everything else turns around it.',
    tip: 'Test your eyes on the bend of the handle: Mizar has a faint companion, Alcor.' },
  { at: 'con:Cas', w: 60, fov: 42, show: ['Cas'], title: 'Cassiopeia',
    text: 'Five bright stars form a W, or an M, depending on the hour. The band of the Milky Way runs directly behind it. In 1572 a new star blazed here, bright enough to see by day; it was a supernova.',
    tip: 'The deeper half of the W points towards the Andromeda Galaxy.' },
  { at: 'dso:M31', w: 80, fov: 26, show: ['And'], tele: 5, faint: 1, title: 'The Andromeda Galaxy',
    text: 'The farthest thing most people will ever see with their own eyes. This pale oval holds hundreds of billions of stars. Its light set out about 2.5 million years ago, before our own species existed.',
    tip: 'Look slightly to one side of it. The edge of your vision is better in the dark.' },
  { at: 'star:Algol', w: 50, fov: 34, show: ['Per'], title: 'Algol, the winking star',
    text: 'Every 2 days and 21 hours Algol loses more than half its light, then recovers. A dimmer star passes in front of a brighter one, and the whole dip takes about ten hours.',
    tip: 'Compare it with its neighbours tonight and again tomorrow.' },
  { at: 'con:Peg', w: 48, fov: 52, show: ['Peg', 'And'], title: 'The Great Square of Pegasus',
    text: 'Four stars mark out a large, strangely empty box. One corner officially belongs to Andromeda. In 1995 astronomers found a planet around a faint star just outside the square: 51 Pegasi b, the first known to orbit a star like the Sun.',
    tip: 'Count the stars you can see inside the square. More than about five means a good dark sky.' },
  { at: 'con:Leo', w: 60, fov: 46, show: ['Leo'], title: 'Leo, the Lion',
    text: 'A backwards question mark forms the lion’s head and mane, with Regulus as the dot. Regulus is 79 light-years away and spins so fast that it bulges at the equator.',
    tip: 'Regulus lies almost on the path of the Sun, so the Moon and planets often pass it.' },
  { at: 'dso:M44', w: 44, fov: 24, show: ['Cnc'], tele: 4, faint: 1, title: 'The Beehive Cluster',
    text: 'To the eye it is a patch of haze in dim Cancer. Galileo turned a telescope on it and counted more than 40 stars. We now know of about a thousand, some 600 light-years away.',
    tip: 'It sits midway between Regulus and Pollux.' },
  { at: 'star:Arcturus', w: 66, fov: 44, show: ['Boo'], title: 'Arcturus',
    text: 'The brightest star in the northern half of the sky is an orange giant 37 light-years away. It is much older than the Sun and moves fast enough to shift by about a Moon’s width every 800 years.',
    tip: 'Follow the curve of the Big Dipper’s handle to land on it.' },
  { at: 'star:Spica', w: 50, fov: 42, show: ['Vir'], title: 'Spica in Virgo',
    text: 'Spica is two hot blue stars whirling around each other in four days, so close that each pulls the other into an egg shape. They are about 250 light-years away.',
    tip: 'From the Dipper’s handle, arc to Arcturus, then carry on to Spica.' },
  { at: 'con:Sco', w: 86, fov: 42, show: ['Sco'], title: 'Scorpius',
    text: 'One of the few constellations that looks like its name. The red heart is Antares, a supergiant so wide that, in the Sun’s place, it would swallow the orbit of Mars. The curved tail ends in a pair of stars, the stinger.',
    tip: 'Antares means rival of Mars. Compare them when both are up.' },
  { at: 'con:Sgr', w: 76, fov: 48, show: ['Sgr'], title: 'The centre of our galaxy',
    text: 'The brightest stars of Sagittarius make a teapot. Just off its spout, 26,000 light-years behind the dust, lies the centre of the Milky Way and a black hole of about four million Suns.',
    tip: 'Sweep the area with binoculars: nearly every patch holds a cluster or nebula.' },
  { at: 'star:Vega', w: 70, fov: 58, show: ['Lyr', 'Cyg', 'Aql'], title: 'Vega and the Summer Triangle',
    text: 'Vega, Deneb and Altair form a huge triangle. Vega and Altair are neighbours, 25 and 17 light-years away. Deneb looks only a little fainter although it is well over a thousand light-years off, which makes it one of the most luminous stars you can see.',
    tip: 'From a dark place, the Milky Way runs right through the triangle.' },
  { at: 'dso:M13', w: 34, fov: 30, show: ['Her'], faint: 1, title: 'The Hercules Cluster',
    text: 'Several hundred thousand stars packed into a ball, more than 20,000 light-years away. In 1974 the Arecibo telescope beamed a short message towards it. It will not arrive for a very long time.',
    tip: 'A round smudge in binoculars, and a ball of stars in a small telescope.' },
  { at: 'con:Cru', w: 92, fov: 34, show: ['Cru'], title: 'The Southern Cross',
    text: 'The smallest constellation is also one of the most useful. Extend the long arm of the cross about four and a half times its length and you reach the south pole of the sky. Drop straight down to find due south.',
    tip: 'The dark patch beside it is the Coalsack, a cloud of dust blocking the Milky Way.' },
  { at: 'star:Rigil Kentaurus', w: 78, fov: 36, show: ['Cen'], title: 'Alpha Centauri, our neighbour',
    text: 'The closest star system to the Sun: 4.4 light-years. What looks like one star is a pair much like our Sun, with a faint third star, Proxima, slightly nearer to us. Proxima has at least one planet of about Earth’s mass.',
    tip: 'With its bright neighbour Hadar, it points towards the Southern Cross.' },
  { at: 'dso:NGC 5139', w: 64, fov: 24, show: ['Cen'], tele: 3, faint: 1, title: 'Omega Centauri',
    text: 'It looks like a fuzzy star. It is really about ten million stars in a ball some 17,000 light-years away, the largest cluster of its kind in our galaxy, and perhaps the leftover core of a smaller galaxy.',
    tip: 'Easy in binoculars and superb in any telescope.' },
  { at: 'star:Canopus', w: 66, fov: 44, show: ['Car'], title: 'Canopus',
    text: 'The second-brightest star in the night sky is only outshone by Sirius because Sirius is so close. Canopus is about 310 light-years away and gives off over ten thousand times the Sun’s light. Spacecraft have long steered by it.',
    tip: 'Look for a steady white star well south of Sirius.' },
  { at: 'dso:LMC', w: 74, fov: 34, show: [], faint: 1, title: 'The Large Magellanic Cloud',
    text: 'It could pass for a scrap of cloud, but it is a separate galaxy orbiting ours, about 160,000 light-years away. In 1987 a star exploded here and became the first supernova visible to the naked eye in almost 400 years.',
    tip: 'Its smaller companion, the Small Magellanic Cloud, lies about 20 degrees away.' },
  { at: 'star:Achernar', w: 46, fov: 44, show: ['Eri'], title: 'Achernar, the river’s end',
    text: 'The final star in the long river Eridanus spins so quickly that it is squashed: much wider across its equator than from pole to pole. It lies about 140 light-years away.',
    tip: 'Trace the river back from here all the way to Orion’s foot.' },
  { at: 'star:Fomalhaut', w: 44, fov: 44, show: ['PsA'], title: 'Fomalhaut, alone in the dark',
    text: 'A solitary bright star in an empty part of the sky. It is young, just 25 light-years away, and circled by wide rings of dust left over from making planets.',
    tip: 'If only one bright star is visible in that direction, this is it.' },
  { at: 'con:CrB', w: 36, fov: 32, show: ['CrB'], title: 'The Northern Crown',
    text: 'A neat half-circle of stars. Near it lies T Coronae Borealis, normally far too faint to see. It flares into view roughly once in 80 years, as it did in 1866 and 1946.',
    tip: 'Learn the pattern now, and you would notice an extra star.' },
];

const PLANET_TEXT = {
  Mercury: 'The hardest of the bright planets to catch, because it never strays far from the Sun. A year there lasts 88 days.',
  Venus: 'Its thick white cloud reflects most of the sunlight that hits it, and hides a surface hot enough to melt lead. A small telescope shows it has phases, like the Moon.',
  Mars: 'Rust in its dust gives Mars that colour. Its brightness changes a great deal as Earth catches up with it and leaves it behind, about every 26 months.',
  Jupiter: 'A steady, creamy light that does not twinkle as stars do. It holds more than twice the mass of all the other planets together. Steady binoculars show up to four moons beside it, the ones Galileo saw in 1610.',
  Saturn: 'A calm, yellowish point to the eye. Almost any telescope shows the rings, which are made of ice and rock and are, in most places, only tens of metres thick.',
  Uranus: 'Just at the limit of the naked eye. It rolls around the Sun on its side.',
  Neptune: 'Never visible without binoculars. It was found in 1846 because its gravity was tugging on Uranus.',
  Moon: 'The dark patches are plains of old lava; the bright areas are older, cratered highlands. The best detail is along the line between light and shadow, where the Sun is rising or setting and every ridge throws a shadow.',
  Sun: 'Never look at the Sun without a proper solar filter.',
};

// name, peak solar longitude (J2000), days either side worth showing, radiant ra/dec, best hourly rate, story
const SHOWERS = [
  ['Quadrantids', 283.15, 1, 230, 49, 80, 'The peak is strong but lasts only a few hours. The dust comes from asteroid 2003 EH1, which may be a dead comet.'],
  ['Lyrids', 32.32, 2, 271, 34, 18, 'People have recorded this shower for about 2,700 years. The dust comes from Comet Thatcher.'],
  ['Eta Aquariids', 45.5, 4, 338, -1, 50, 'Fast meteors from Halley’s Comet, best before dawn and from the southern half of the world.'],
  ['Southern Delta Aquariids', 127.6, 4, 340, -16, 25, 'A steady shower of fainter meteors, best from the southern half of the world.'],
  ['Perseids', 140, 4, 48, 58, 100, 'Fast, bright meteors, many leaving trails. The dust comes from Comet Swift–Tuttle.'],
  ['Orionids', 208, 3, 95, 16, 20, 'Fast meteors made of dust from Halley’s Comet.'],
  ['Leonids', 235.27, 2, 152, 22, 15, 'Very fast meteors from Comet Tempel–Tuttle. Quiet in most years, and now and then a storm.'],
  ['Geminids', 262.2, 3, 112, 33, 150, 'The richest shower of most years: slow, bright and often coloured. The dust comes from an asteroid, Phaethon.'],
  ['Ursids', 270.7, 1.5, 217, 76, 10, 'A small shower that few people watch for, because it peaks just before Christmas. The dust comes from Comet Tuttle.'],
];
