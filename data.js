// Airports: code, name, city, lat, lon, IANA tz, runways [id, approx true heading, opposite id], default landing id
// Runway headings are approximate true bearings for wind logic only. Verify before relying on them.
const AIRPORTS = [
  ['SFO','San Francisco','San Francisco',37.6213,-122.3790,'America/Los_Angeles',[['28',297,'10'],['01',27,'19']],'28'],
  ['LAX','Los Angeles','Los Angeles',33.9416,-118.4085,'America/Los_Angeles',[['25',263,'07']]],
  ['SAN','San Diego','San Diego',32.7338,-117.1933,'America/Los_Angeles',[['27',280,'09']]],
  ['SEA','Seattle-Tacoma','Seattle',47.4502,-122.3088,'America/Los_Angeles',[['34',358,'16']]],
  ['YVR','Vancouver','Vancouver',49.1967,-123.1815,'America/Vancouver',[['26',280,'08']]],
  ['JFK','New York JFK','New York',40.6413,-73.7781,'America/New_York',[['22',211,'04'],['31',301,'13']]],
  ['EWR','Newark','New York',40.6895,-74.1745,'America/New_York',[['22',206,'04']]],
  ['BOS','Boston Logan','Boston',42.3656,-71.0096,'America/New_York',[['22',215,'04'],['27',257,'09'],['33',315,'15']]],
  ['YYZ','Toronto Pearson','Toronto',43.6777,-79.6248,'America/Toronto',[['24',230,'06'],['33',317,'15']]],
  ['MIA','Miami','Miami',25.7959,-80.2870,'America/New_York',[['27',270,'09']]],
  ['ATL','Atlanta','Atlanta',33.6407,-84.4277,'America/New_York',[['26',270,'08']]],
  ['ORD','Chicago O\'Hare','Chicago',41.9742,-87.9073,'America/Chicago',[['28',270,'10'],['22',220,'04']]],
  ['DFW','Dallas Fort Worth','Dallas',32.8998,-97.0403,'America/Chicago',[['35',359,'17']]],
  ['HNL','Honolulu','Honolulu',21.3245,-157.9251,'Pacific/Honolulu',[['08',87,'26'],['04',46,'22']]],
  ['MEX','Mexico City','Mexico City',19.4361,-99.0719,'America/Mexico_City',[['05',50,'23']]],
  ['GRU','Sao Paulo Guarulhos','Sao Paulo',-23.4356,-46.4731,'America/Sao_Paulo',null],
  ['LHR','London Heathrow','London',51.4700,-0.4543,'Europe/London',[['27',270,'09']]],
  ['LGW','London Gatwick','London',51.1537,-0.1821,'Europe/London',[['26',260,'08']]],
  ['CDG','Paris Charles de Gaulle','Paris',49.0097,2.5479,'Europe/Paris',[['27',267,'09']]],
  ['ORY','Paris Orly','Paris',48.7262,2.3652,'Europe/Paris',[['24',242,'06']]],
  ['AMS','Amsterdam Schiphol','Amsterdam',52.3105,4.7683,'Europe/Amsterdam',[['18',183,'36'],['24',238,'06'],['27',267,'09']]],
  ['FRA','Frankfurt','Frankfurt',50.0379,8.5622,'Europe/Berlin',[['25',252,'07'],['18',180,'36']]],
  ['MUC','Munich','Munich',48.3538,11.7861,'Europe/Berlin',[['26',263,'08']]],
  ['ZRH','Zurich','Zurich',47.4582,8.5555,'Europe/Zurich',[['14',140,'32'],['16',155,'34'],['28',280,'10']]],
  ['MAD','Madrid Barajas','Madrid',40.4983,-3.5676,'Europe/Madrid',[['32',322,'14'],['18',180,'36']]],
  ['BCN','Barcelona','Barcelona',41.2974,2.0833,'Europe/Madrid',[['25',245,'07'],['20',200,'02']]],
  ['FCO','Rome Fiumicino','Rome',41.8003,12.2389,'Europe/Rome',[['16',160,'34'],['25',252,'07']]],
  ['LIS','Lisbon','Lisbon',38.7742,-9.1342,'Europe/Lisbon',[['21',205,'03']]],
  ['DUB','Dublin','Dublin',53.4264,-6.2499,'Europe/Dublin',[['28',280,'10'],['34',340,'16']]],
  ['CPH','Copenhagen','Copenhagen',55.6180,12.6560,'Europe/Copenhagen',[['22',225,'04'],['30',305,'12']]],
  ['OSL','Oslo','Oslo',60.1976,11.1004,'Europe/Oslo',[['19',195,'01']]],
  ['ARN','Stockholm Arlanda','Stockholm',59.6519,17.9186,'Europe/Stockholm',[['19',190,'01'],['26',260,'08']]],
  ['HEL','Helsinki','Helsinki',60.3172,24.9633,'Europe/Helsinki',[['22',225,'04'],['33',327,'15']]],
  ['KEF','Reykjavik Keflavik','Reykjavik',63.9850,-22.6056,'Atlantic/Reykjavik',null],
  ['VIE','Vienna','Vienna',48.1103,16.5697,'Europe/Vienna',[['29',295,'11'],['34',345,'16']]],
  ['ATH','Athens','Athens',37.9364,23.9445,'Europe/Athens',[['21',215,'03']]],
  ['IST','Istanbul','Istanbul',41.2753,28.7519,'Europe/Istanbul',[['34',351,'16'],['27',270,'09']]],
  ['CAI','Cairo','Cairo',30.1219,31.4056,'Africa/Cairo',[['23',230,'05']]],
  ['JNB','Johannesburg','Johannesburg',-26.1392,28.2460,'Africa/Johannesburg',null],
  ['DXB','Dubai','Dubai',25.2532,55.3657,'Asia/Dubai',[['30',300,'12']]],
  ['AUH','Abu Dhabi','Abu Dhabi',24.4330,54.6511,'Asia/Dubai',[['31',312,'13']]],
  ['DOH','Doha Hamad','Doha',25.2731,51.6081,'Asia/Qatar',[['34',342,'16']]],
  ['DEL','Delhi','Delhi',28.5562,77.1000,'Asia/Kolkata',[['28',280,'10'],['29',290,'11'],['27',270,'09']]],
  ['BOM','Mumbai','Mumbai',19.0896,72.8656,'Asia/Kolkata',[['27',270,'09'],['32',318,'14']]],
  ['AMD','Ahmedabad','Ahmedabad',23.0772,72.6347,'Asia/Kolkata',[['23',232,'05']]],
  ['BLR','Bengaluru','Bengaluru',13.1986,77.7066,'Asia/Kolkata',[['27',270,'09']]],
  ['HYD','Hyderabad','Hyderabad',17.2403,78.4294,'Asia/Kolkata',[['27',270,'09']]],
  ['MAA','Chennai','Chennai',12.9941,80.1709,'Asia/Kolkata',[['25',250,'07'],['30',298,'12']]],
  ['CCU','Kolkata','Kolkata',22.6547,88.4467,'Asia/Kolkata',[['19',192,'01']]],
  ['SIN','Singapore Changi','Singapore',1.3644,103.9915,'Asia/Singapore',[['20',200,'02']]],
  ['KUL','Kuala Lumpur','Kuala Lumpur',2.7456,101.7099,'Asia/Kuala_Lumpur',[['32',323,'14']]],
  ['BKK','Bangkok Suvarnabhumi','Bangkok',13.6900,100.7501,'Asia/Bangkok',[['19',195,'01']]],
  ['HKG','Hong Kong','Hong Kong',22.3080,113.9185,'Asia/Hong_Kong',[['25',252,'07']]],
  ['TPE','Taipei Taoyuan','Taipei',25.0797,121.2342,'Asia/Taipei',[['23',232,'05']]],
  ['PVG','Shanghai Pudong','Shanghai',31.1443,121.8083,'Asia/Shanghai',[['35',347,'17']]],
  ['PEK','Beijing Capital','Beijing',40.0799,116.6031,'Asia/Shanghai',[['36',0,'18']]],
  ['ICN','Seoul Incheon','Seoul',37.4602,126.4407,'Asia/Seoul',[['33',325,'15']]],
  ['NRT','Tokyo Narita','Tokyo',35.7720,140.3929,'Asia/Tokyo',[['34',337,'16']]],
  ['HND','Tokyo Haneda','Tokyo',35.5494,139.7798,'Asia/Tokyo',[['34',337,'16'],['22',215,'04'],['23',228,'05']]],
  ['SYD','Sydney','Sydney',-33.9399,151.1753,'Australia/Sydney',[['34',347,'16'],['25',255,'07']]],
  ['MEL','Melbourne','Melbourne',-37.6690,144.8410,'Australia/Melbourne',[['34',350,'16'],['27',278,'09']]],
  ['AKL','Auckland','Auckland',-37.0082,174.7850,'Pacific/Auckland',[['23',252,'05']]],
].map(a => ({ code: a[0], name: a[1], city: a[2], lat: a[3], lon: a[4], tz: a[5], rw: a[6], def: a[7] }));

// Generic cabin templates. Real rows vary by airline and cabin.
const AIRCRAFT = [
  { id: 'A320', name: 'Airbus A320', layout: 'ABC DEF', rows: 30, wing: [10, 17] },
  { id: 'A321', name: 'Airbus A321', layout: 'ABC DEF', rows: 36, wing: [13, 20] },
  { id: 'A220', name: 'Airbus A220-300', layout: 'AC DEF', rows: 28, wing: [10, 16] },
  { id: 'B738', name: 'Boeing 737-800', layout: 'ABC DEF', rows: 32, wing: [11, 18] },
  { id: 'B38M', name: 'Boeing 737 MAX 8', layout: 'ABC DEF', rows: 32, wing: [11, 18] },
  { id: 'B789', name: 'Boeing 787-9', layout: 'ABC DEF HJK', rows: 40, wing: [16, 25], dimmable: true },
  { id: 'B77W', name: 'Boeing 777-300ER', layout: 'ABC DEFG HJK', rows: 48, wing: [20, 31] },
  { id: 'A359', name: 'Airbus A350-900', layout: 'ABC DEF HJK', rows: 40, wing: [16, 25] },
  { id: 'A333', name: 'Airbus A330-300', layout: 'AC DEFG HK', rows: 40, wing: [15, 24] },
  { id: 'A388', name: 'Airbus A380 (main deck)', layout: 'ABC DEFG HJK', rows: 50, wing: [20, 33] },
  { id: 'B748', name: 'Boeing 747 (main deck)', layout: 'ABC DEFG HJK', rows: 50, wing: [22, 34] },
  { id: 'B763', name: 'Boeing 767', layout: 'AC DEF HK', rows: 36, wing: [14, 22] },
  { id: 'B752', name: 'Boeing 757', layout: 'ABC DEF', rows: 38, wing: [12, 20] },
  { id: 'E175', name: 'Regional jet (2-2)', layout: 'AC DF', rows: 20, wing: [7, 12] },
  { id: 'ATR7', name: 'Turboprop (high wing)', layout: 'AC DF', rows: 18, wing: [3, 7], highWing: true },
];

// Everyday, local and older names that the airport data files under something else
const PLACE_NAMES = {
  // Europe
  TIA: 'tirane;tirana', VIE: 'wien', BRU: 'bruxelles;brussel;brussels', CRL: 'bruxelles;brussel;brussels', PRG: 'praha', CPH: 'kobenhavn', MUC: 'munchen;muenchen', CGN: 'koln;koeln;cologne', NUE: 'nurnberg', ZRH: 'zurich;zuerich',
  HAJ: 'hanover', ATH: 'athina;Αθήνα', SKG: 'saloniki', HER: 'crete;kriti;iraklion', CHQ: 'crete;kriti;hania', JTR: 'santorini;thira', KEF: 'iceland;reykjavik', FCO: 'roma', CIA: 'roma', MXP: 'milano', LIN: 'milano', BGY: 'milano', VCE: 'venezia', FLR: 'firenze;florence', NAP: 'napoli;naples', TRN: 'torino', GOA: 'genova', PMO: 'sicily', CTA: 'sicily',
  NCE: 'monaco;monte carlo;cote d azur', PRN: 'prishtina;pristina', TOS: 'tromso', WAW: 'warszawa', LCJ: 'lodz', LIS: 'lisboa', OTP: 'bucuresti;bucharest', RMO: 'chisinau;kishinev', KIV: 'chisinau;kishinev', SVO: 'moskva;moscow', DME: 'moskva;moscow', VKO: 'moskva;moscow', LED: 'st petersburg;sankt peterburg', BEG: 'beograd', SVQ: 'sevilla;seville', PMI: 'mallorca;majorca;palma', AGP: 'costa del sol', TFS: 'tenerife;canary islands', LPA: 'gran canaria;canary islands', GOT: 'goteborg;gothenburg', GVA: 'geneve;genf;geneva', BSL: 'basle;basel', ADB: 'izmir', SAW: 'istanbul', DLM: 'marmaris;fethiye', BJV: 'bodrum',
  // Americas
  JFK: 'nyc;ny;new york;new york city', LGA: 'nyc;ny;new york;new york city', EWR: 'nyc;new york;new york city', LAX: 'la', SFO: 'sf;san fran;frisco', SJC: 'silicon valley', ORD: 'ohare;chi', FLL: 'ft lauderdale', DCA: 'dc;washington dc;washington', IAD: 'dc;washington dc;washington', PHL: 'philly', LAS: 'vegas;las vegas', MSY: 'nola', HNL: 'hawaii;oahu;waikiki', OGG: 'hawaii;maui', KOA: 'hawaii;big island', LIH: 'hawaii;kauai', STL: 'st louis', MSP: 'twin cities;st paul', SLC: 'salt lake', MCO: 'disney world', DFW: 'ft worth', RDU: 'raleigh;durham', ANC: 'alaska',
  YYZ: 'gta', YUL: 'montreal', YQB: 'quebec city', MEX: 'cdmx;ciudad de mexico;mexico df', CUN: 'tulum;playa del carmen;riviera maya', SJD: 'cabo;los cabos', GIG: 'rio', SDU: 'rio', GRU: 'sampa;sao paulo', CGH: 'sampa;sao paulo', EZE: 'buenos aires', PUJ: 'dominican republic', CUZ: 'machu picchu;cusco;cuzco',
  // Asia, Middle East, Africa, Pacific
  DEL: 'delhi;new delhi', BOM: 'bombay', BLR: 'bangalore;bengaluru', MAA: 'madras', CCU: 'calcutta', COK: 'cochin;kochi', TRV: 'trivandrum;thiruvananthapuram', VNS: 'banaras;benares;kashi', IXE: 'mangalore;mangaluru', VTZ: 'vizag', GOI: 'goa', GOX: 'goa', IXL: 'ladakh;leh', SXR: 'kashmir', PBH: 'thimphu;bhutan', KTM: 'nepal', CMB: 'sri lanka', MLE: 'maldives',
  HKG: 'hongkong', PEK: 'peking', PKX: 'peking', CAN: 'canton', XIY: 'xian', MFM: 'macao', TPE: 'taiwan', KIX: 'kyoto;osaka', ITM: 'kyoto;osaka', OKA: 'okinawa', CTS: 'hokkaido', KUL: 'kl;kuala lumpur', SIN: 'spore', DPS: 'bali', CGK: 'jakarta', LPQ: 'luang prabang', UBN: 'ulan bator;ulaanbaatar', KLO: 'boracay', MPH: 'boracay', DAD: 'danang;hoi an', SGN: 'saigon;hcmc;ho chi minh', HKT: 'phuket', USM: 'koh samui;ko samui', RGN: 'rangoon', BKK: 'krung thep', PNH: 'cambodia', REP: 'angkor wat', SAI: 'angkor wat;siem reap',
  AMM: 'amman', ICN: '서울', GMP: '서울', NGO: 'nagoya', CGP: 'chittagong', NAV: 'cappadocia', ASR: 'cappadocia', JED: 'mecca;makkah', MED: 'madinah', DXB: 'uae', TLV: 'jerusalem', CAI: 'pyramids;القاهرة', CMN: 'casa', RAK: 'marrakesh;marrakech', ZNZ: 'zanzibar', JRO: 'kilimanjaro', JNB: 'joburg;jozi', CPT: 'kaapstad', NBO: 'kenya', MRU: 'mauritius', SEZ: 'seychelles', NAN: 'fiji', PPT: 'tahiti',
};

// Traveller-reported views, only where a source says so.
const NOTES = [
  { ap: 'LHR', when: 'arr', rw: '27', side: 'R', text: 'Right side: central London, the Thames and the London Eye on the final minutes.', src: 'https://www.theflightclub.it/en/2026/11/airports-with-a-view-which-side-of-the-plane-should-you-sit-on-to-enjoy-the-view-during-landing/' },
  { ap: 'CDG', when: 'arr', rw: '27', side: 'R', text: 'Right side: travellers report the best chance of seeing Paris when landing westward.', src: 'https://www.flyertalk.com/forum/24465757-post11.html' },
  { ap: 'CDG', when: 'arr', rw: '09', side: 'L', text: 'Left side: travellers report the better side for Paris when landing eastward.', src: 'https://www.flyertalk.com/forum/24465757-post11.html' },
  { ap: 'CDG', when: 'dep', rw: '27', side: 'L', text: 'Left side: on westward take-offs, western Paris can show as you climb.', src: 'https://www.flyertalk.com/forum/24465757-post11.html' },
  { ap: 'SAN', when: 'arr', rw: '27', side: 'L', text: 'Left side: downtown San Diego on the usual westward landing.', src: 'https://www.flyertalk.com/forum/travelbuzz/2193383-best-window-view-seats-printerfriendly.html' },
  { ap: 'EWR', when: 'arr', rw: '22', side: 'L', text: 'Left side: a good chance of the Manhattan skyline on southbound landings.', src: 'https://www.theflightclub.it/en/2023/07/destra-o-sinistra-come-e-su-quali-voli-scegliere-il-lato-giusto-della-cabina/amp/' },
  { ap: 'HND', when: 'arr', fromWest: true, side: 'L', text: 'Left side: Mt. Fuji on clear days when arriving from the west.', src: 'https://www.jal.co.jp/en/dom/mt_fuji/' },
  { ap: 'SFO', when: 'arr', rw: '28', side: 'either', text: 'Either side: 28L and 28R are 750 ft apart. Since Aug 2026 approaches are staggered, so a jet may show up beside you, offset.', src: 'https://aeroxplorer.com/articles/faa-eases-but-doesnt-lift-sfos-parallel-landing-restrictions' },
];

const EXAMPLES = [
  { label: 'SFO to Paris, afternoon', o: 'SFO', d: 'CDG', time: '15:40', ac: 'B77W' },
  { label: 'Delhi to Mumbai, morning', o: 'DEL', d: 'BOM', time: '08:00', ac: 'A321' },
  { label: 'London to New York, midday', o: 'LHR', d: 'JFK', time: '11:30', ac: 'B789' },
  { label: 'SFO to Tokyo, lunchtime', o: 'SFO', d: 'HND', time: '12:00', ac: 'B789' },
  { label: 'Paris to Delhi, evening', o: 'CDG', d: 'DEL', time: '21:30', ac: 'B789' },
];

if (typeof module !== 'undefined') module.exports = { AIRPORTS, AIRCRAFT, NOTES, EXAMPLES };
