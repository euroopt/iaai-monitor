'use strict';

const MODELS_DB = {
  'Acura':         ['ILX','Integra','MDX','NSX','RDX','RLX','TL','TLX','TSX','ZDX'],
  'Alfa Romeo':    ['4C','Giulia','Giulietta','GTV','Spider','Stelvio','Tonale'],
  'Audi':          ['A3','A4','A5','A6','A7','A8','e-tron','Q3','Q5','Q7','Q8','R8','RS3','RS5','RS6','RS7','S3','S4','S5','S6','S7','S8','SQ5','SQ7','TT'],
  'BMW':           ['1 Series','2 Series','3 Series','4 Series','5 Series','6 Series','7 Series','8 Series','i3','i4','i7','i8','iX','M2','M3','M4','M5','M6','M8','X1','X2','X3','X4','X5','X6','X7','Z4'],
  'Buick':         ['Cascada','Enclave','Encore','Encore GX','Envision','LaCrosse','LeSabre','Lucerne','Regal','Riviera','Verano'],
  'Cadillac':      ['ATS','CT4','CT5','CT6','CTS','DTS','Escalade','Escalade ESV','ELR','Lyriq','SRX','STS','XT4','XT5','XT6','XTS'],
  'Chevrolet':     ['Blazer','Bolt EUV','Bolt EV','Camaro','Colorado','Corvette','Cruze','Equinox','Express','HHR','Impala','Malibu','Monte Carlo','Silverado 1500','Silverado 2500HD','Silverado 3500HD','Sonic','Spark','Suburban','Tahoe','Trailblazer','Traverse','Trax'],
  'Chrysler':      ['200','300','Pacifica','PT Cruiser','Sebring','Town & Country','Voyager'],
  'Dodge':         ['Challenger','Charger','Dakota','Dart','Durango','Grand Caravan','Journey','Neon','Ram 1500','Viper'],
  'Ferrari':       ['296','456','488','575','599','612','812','California','F8','GTC4Lusso','LaFerrari','Portofino','Roma','SF90'],
  'Fiat':          ['124 Spider','500','500L','500X','Bravo','Doblo','Ducato','Freemont','Punto','Tipo'],
  'Ford':          ['Bronco','Bronco Sport','C-Max','EcoSport','Edge','Escape','Expedition','Explorer','F-150','F-250','F-350','F-450','Fiesta','Flex','Focus','Fusion','Galaxy','Maverick','Mustang','Mustang Mach-E','Ranger','Taurus','Transit','Transit Connect'],
  'Genesis':       ['G70','G80','G90','GV70','GV80','GV90'],
  'GMC':           ['Acadia','Canyon','Envoy','Jimmy','Safari','Sierra 1500','Sierra 2500HD','Sierra 3500HD','Sonoma','Terrain','Yukon','Yukon XL'],
  'Honda':         ['Accord','Civic','Clarity','CR-V','CR-Z','Element','Fit','HR-V','Insight','Odyssey','Passport','Pilot','Prologue','Ridgeline','S2000'],
  'Hummer':        ['H1','H2','H3','EV'],
  'Hyundai':       ['Accent','Azera','Elantra','Elantra GT','Elantra N','Genesis','Ioniq','Ioniq 5','Ioniq 6','Kona','Nexo','Palisade','Santa Cruz','Santa Fe','Sonata','Tiburon','Tucson','Veloster','Venue'],
  'Infiniti':      ['EX35','EX37','FX35','FX37','FX50','G25','G35','G37','JX35','M35','M37','M56','Q30','Q40','Q45','Q50','Q60','Q70','QX30','QX50','QX55','QX56','QX60','QX70','QX80'],
  'Jaguar':        ['E-Pace','F-Pace','F-Type','I-Pace','S-Type','X-Type','XE','XF','XJ','XK'],
  'Jeep':          ['Cherokee','Commander','Compass','Gladiator','Grand Cherokee','Grand Cherokee L','Grand Wagoneer','Liberty','Patriot','Renegade','Wagoneer','Wrangler'],
  'Kia':           ['Cadenza','Carnival','EV6','Forte','K5','K900','Niro','Optima','Rio','Seltos','Sorento','Soul','Sportage','Stinger','Stonic','Telluride'],
  'Land Rover':    ['Defender','Discovery','Discovery Sport','Freelander','LR2','LR3','LR4','Range Rover','Range Rover Evoque','Range Rover Sport','Range Rover Velar'],
  'Lexus':         ['CT','ES','GS','GX','IS','LC','LS','LX','NX','RC','RX','RZ','UX'],
  'Lincoln':       ['Aviator','Corsair','MKC','MKS','MKT','MKX','MKZ','Navigator','Town Car'],
  'Mazda':         ['CX-3','CX-30','CX-5','CX-50','CX-60','CX-9','Mazda2','Mazda3','Mazda5','Mazda6','MX-30','MX-5 Miata','RX-8'],
  'Mercedes-Benz': ['A-Class','AMG GT','B-Class','C-Class','CLA','CLE','CLK','CLS','E-Class','EQB','EQE','EQS','G-Class','GLA','GLB','GLC','GLE','GLK','GLS','ML-Class','S-Class','SL','SLC','SLK','Sprinter','V-Class'],
  'Mini':          ['Clubman','Convertible','Cooper','Cooper S','Countryman','Paceman'],
  'Mitsubishi':    ['Eclipse','Eclipse Cross','Galant','i-MiEV','Lancer','Mirage','Outlander','Outlander PHEV','Outlander Sport','Raider'],
  'Nissan':        ['370Z','Altima','Armada','Frontier','GT-R','Juke','Kicks','Leaf','Maxima','Murano','NV','NV200','Pathfinder','Quest','Rogue','Rogue Sport','Sentra','Titan','Titan XD','Versa','Xterra'],
  'Pontiac':       ['Aztek','Bonneville','Firebird','G5','G6','G8','Grand Am','Grand Prix','GTO','Montana','Solstice','Torrent','Vibe'],
  'Porsche':       ['718 Boxster','718 Cayman','911','918','Cayenne','Macan','Panamera','Taycan'],
  'Ram':           ['1500','2500','3500','4500','5500','ProMaster','ProMaster City'],
  'Saab':          ['9-3','9-4X','9-5','9-7X'],
  'Saturn':        ['Aura','Ion','Outlook','Sky','Vue'],
  'Scion':         ['FR-S','iA','iM','iQ','tC','xB','xD'],
  'Subaru':        ['Ascent','BRZ','Crosstrek','Forester','Impreza','Legacy','Outback','Solterra','WRX','XV'],
  'Suzuki':        ['Equator','Grand Vitara','Kizashi','SX4','Swift','Vitara','XL7'],
  'Tesla':         ['Cybertruck','Model 3','Model S','Model X','Model Y','Roadster'],
  'Toyota':        ['4Runner','86','Avalon','bZ4X','C-HR','Camry','Celica','Corolla','Corolla Cross','FJ Cruiser','GR86','GR Corolla','GR Supra','Highlander','Land Cruiser','Matrix','Mirai','MR2','Prius','Prius C','Prius Prime','Prius V','RAV4','RAV4 Prime','Sequoia','Sienna','Supra','Tacoma','Tundra','Venza','Yaris'],
  'Volkswagen':    ['Arteon','Atlas','Atlas Cross Sport','Beetle','CC','EOS','Golf','Golf Alltrack','Golf GTI','Golf R','Golf SportWagen','ID.4','Jetta','Jetta GLI','Passat','Phaeton','Routan','Taos','Tiguan','Touareg'],
  'Volvo':         ['C30','C40','C70','S40','S60','S80','S90','V40','V60','V70','V90','XC40','XC60','XC70','XC90'],
};

function getModels(make) {
  return MODELS_DB[make] || [];
}

module.exports = { MODELS_DB, getModels };
