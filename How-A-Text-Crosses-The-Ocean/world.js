// Cities as [latitude, longitude], and simplified corridors that real undersea cables follow.
const CITIES = {
  'New York': [40.7, -74], London: [51.5, -.1], Lisbon: [38.7, -9.1], Marseille: [43.3, 5.4], Miami: [25.8, -80.2], 'Los Angeles': [34, -118.2],
  Honolulu: [21.3, -157.9], Suva: [-18.1, 178.4], Sydney: [-33.9, 151.2], Auckland: [-36.8, 174.8], Tokyo: [35.7, 139.7], Guam: [13.4, 144.8],
  'Hong Kong': [22.3, 114.2], Singapore: [1.3, 103.8], Mumbai: [19, 72.9], Djibouti: [11.6, 43.1], Mombasa: [-4, 39.7], Nairobi: [-1.3, 36.8],
  Cairo: [30, 31.2], 'Cape Town': [-33.9, 18.4], Lagos: [6.5, 3.4], Dakar: [14.7, -17.5], Fortaleza: [-3.7, -38.5], 'São Paulo': [-23.6, -46.6],
  Santiago: [-33.4, -70.7], Perth: [-32, 115.9],
};
// from, to, then the points at sea it passes through
const CABLES = [
  ['New York', 'London', [40.2, -70], [44, -50], [50, -20], [49.5, -6.5], [50.2, -1]], ['New York', 'Lisbon', [39, -68], [41, -40]], ['New York', 'Miami', [38, -73], [31, -78]],
  ['New York', 'Los Angeles'], ['Miami', 'Fortaleza', [26, -77], [21, -65], [8, -48]], ['Fortaleza', 'São Paulo', [-8, -34], [-18, -38], [-24.5, -45]],
  ['Fortaleza', 'Lisbon', [12, -31], [28, -20]], ['Fortaleza', 'Lagos', [-1, -20], [2, 0]], ['Lisbon', 'London', [43.5, -10.5], [48.8, -6], [50.2, -1]],
  ['Lisbon', 'Marseille', [36.4, -9.2], [35.95, -5.6], [37.5, 0], [41, 5]], ['Lisbon', 'Dakar', [30, -14], [20, -18.7]], ['Dakar', 'Lagos', [9, -16.5], [3.5, -8], [4.5, 2]],
  ['Lagos', 'Cape Town', [1, 4.5], [-12, 7], [-28, 13]], ['Marseille', 'Cairo', [40, 8], [37.7, 11.2], [35, 17], [32.5, 28]], ['Cairo', 'Djibouti', [29.5, 32.6], [26, 35], [19, 39], [12.8, 43.1]],
  ['Djibouti', 'Mumbai', [12.8, 50], [16, 62]], ['Djibouti', 'Mombasa', [12.4, 52], [2, 51], [-3.5, 43]], ['Mombasa', 'Nairobi'], ['Mombasa', 'Cape Town', [-14, 42], [-24, 38], [-31, 33], [-35.6, 25]],
  ['Mumbai', 'Singapore', [7, 75.5], [4.8, 81], [6.2, 95], [3, 100.6]], ['Singapore', 'Hong Kong', [5, 106.5], [13, 111.5]], ['Hong Kong', 'Tokyo', [21, 120.5], [29, 131], [33.8, 139]],
  ['Singapore', 'Perth', [-3, 106.3], [-6.2, 105.4], [-20, 111]], ['Perth', 'Sydney', [-35, 114.3], [-37, 130], [-39.7, 145], [-38, 150.6]], ['Tokyo', 'Los Angeles', [42, 160], [47, -165], [40, -130]],
  ['Tokyo', 'Guam'], ['Guam', 'Sydney', [-2.5, 157], [-13, 158], [-27, 155]], ['Guam', 'Honolulu'], ['Los Angeles', 'Honolulu'], ['Honolulu', 'Suva'], ['Suva', 'Sydney', [-23, 170], [-32, 157]],
  ['Sydney', 'Auckland', [-34, 165]], ['Auckland', 'Suva'], ['Los Angeles', 'Santiago', [23, -114], [4, -92], [-20, -76]],
];
