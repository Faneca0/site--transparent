// Curated points, approximate coordinates and planning duration, not opening hours.
const point=(id,name,pt,lat,lon,min,type,site)=>({id,name,pt,lat,lon,min,type,site});
const day=(en,pt,points)=>({en,pt,points});
export const cities={
lisbon:{en:'Lisbon',pt:'Lisboa',country:'Portugal',source:'https://www.visitlisboa.com/en/places/alfama',currency:'EUR',days:[
day('Baixa & Alfama','Baixa e Alfama',[
point('castelo','São Jorge Castle','Castelo de São Jorge',38.7139,-9.1335,65,'ticket','https://castelodesaojorge.pt/'),
point('graca','Graça viewpoint','Miradouro da Graça',38.7162,-9.1317,20,'outside'),
point('portas','Portas do Sol','Portas do Sol',38.7126,-9.1304,15,'outside'),
point('luzia','Santa Luzia viewpoint','Miradouro de Santa Luzia',38.7117,-9.1307,15,'outside'),
point('se','Lisbon Cathedral','Sé de Lisboa',38.7098,-9.1327,30,'ticket','https://www.sedelisboa.pt/'),
point('comercio','Praça do Comércio','Praça do Comércio',38.7078,-9.1367,25,'outside'),
point('augusta','Rua Augusta Arch','Arco da Rua Augusta',38.7084,-9.1368,20,'ticket','https://www.visitlisboa.com/'),
point('justa','Santa Justa Lift','Elevador de Santa Justa',38.7121,-9.1393,20,'outside'),
point('rossio','Rossio Square','Praça do Rossio',38.7139,-9.1394,20,'outside')]),
day('Belém','Belém',[
point('torre','Belém Tower','Torre de Belém',38.6916,-9.2160,30,'outside','https://www.visitlisboa.com/en/places/torre-de-belem'),
point('combat','Monument to Overseas Combatants','Monumento aos Combatentes do Ultramar',38.6930,-9.2178,15,'outside'),
point('padrao','Monument to the Discoveries','Padrão dos Descobrimentos',38.6936,-9.2057,30,'ticket','https://padraodosdescobrimentos.pt/'),
point('ccb','Belém Cultural Centre','Centro Cultural de Belém',38.6957,-9.2096,25,'outside'),
point('jeronimos','Jerónimos Monastery','Mosteiro dos Jerónimos',38.6974,-9.2065,75,'ticket','https://www.museusemonumentos.pt/'),
point('marinha','Maritime Museum','Museu de Marinha',38.6976,-9.2098,55,'ticket','https://ccm.marinha.pt/'),
point('pasteis','Pastéis de Belém','Pastéis de Belém',38.6975,-9.2032,30,'optional'),
point('coches','National Coach Museum','Museu Nacional dos Coches',38.6968,-9.1989,60,'ticket','https://www.museusemonumentos.pt/'),
point('maat','MAAT riverside','MAAT (marginal)',38.6959,-9.1940,25,'outside','https://www.maat.pt/')])]},
rome:{en:'Rome',pt:'Roma',country:'Italy',source:'https://www.turismoroma.it/en/itineraries/rome-72-hours',currency:'EUR',days:[
day('Ancient Rome & historic centre','Roma antiga e centro histórico',[
point('colosseum','Colosseum','Coliseu',41.8902,12.4922,80,'ticket','https://ticketing.colosseo.it/en/'),
point('constantine','Arch of Constantine','Arco de Constantino',41.8898,12.4907,15,'outside'),
point('forum','Roman Forum & Palatine Hill','Fórum Romano e Palatino',41.8925,12.4853,105,'ticket','https://ticketing.colosseo.it/en/'),
point('campidoglio','Capitoline Hill','Campidoglio',41.8931,12.4827,25,'outside'),
point('venezia','Piazza Venezia & Vittoriano','Piazza Venezia e Vittoriano',41.8956,12.4824,30,'outside'),
point('trevi','Trevi Fountain','Fonte de Trevi',41.9009,12.4833,25,'outside'),
point('pantheon','Pantheon','Panteão',41.8986,12.4769,40,'ticket','https://www.pantheonroma.com/'),
point('navona','Piazza Navona','Piazza Navona',41.8992,12.4731,25,'outside'),
point('campo','Campo de’ Fiori','Campo de’ Fiori',41.8956,12.4722,20,'outside')]),
day('Vatican, river & central Rome','Vaticano, rio e centro de Roma',[
point('vatican','Vatican Museums & Sistine Chapel','Museus do Vaticano e Capela Sistina',41.9065,12.4536,120,'ticket','https://www.museivaticani.va/'),
point('peter','St Peter’s Basilica','Basílica de São Pedro',41.9022,12.4539,55,'optional','https://www.basilicasanpietro.va/'),
point('square','St Peter’s Square','Praça de São Pedro',41.9023,12.4573,20,'outside'),
point('angelo','Castel Sant’Angelo','Castelo de Santo Ângelo',41.9031,12.4663,55,'ticket','https://www.turismoroma.it/'),
point('bridge','Ponte Sant’Angelo','Ponte Sant’Angelo',41.9017,12.4667,15,'outside'),
point('pace','Piazza del Popolo','Piazza del Popolo',41.9107,12.4763,25,'outside'),
point('pincio','Pincio Terrace','Terraço do Pincio',41.9101,12.4791,20,'outside'),
point('spanish','Spanish Steps','Escadaria da Praça de Espanha',41.9059,12.4823,25,'outside'),
point('barberini','Piazza Barberini','Piazza Barberini',41.9038,12.4886,15,'outside')])]},
paris:{en:'Paris',pt:'Paris',country:'France',source:'https://parisjetaime.com/eng/article/mythical-paris-a894',currency:'EUR',days:[
day('Historic Paris to Champs-Élysées','Paris histórico e Champs-Élysées',[
point('notre','Notre-Dame Cathedral','Catedral de Notre-Dame',48.8530,2.3499,45,'optional','https://www.notredamedeparis.fr/'),
point('chapelle','Sainte-Chapelle','Sainte-Chapelle',48.8554,2.3450,40,'ticket','https://www.sainte-chapelle.fr/'),
point('neuf','Pont Neuf','Pont Neuf',48.8571,2.3411,15,'outside'),
point('louvre','Louvre Museum','Museu do Louvre',48.8606,2.3376,120,'ticket','https://www.louvre.fr/'),
point('royal','Palais-Royal gardens','Jardins do Palais-Royal',48.8637,2.3371,20,'outside'),
point('tuileries','Tuileries Garden','Jardim das Tulherias',48.8635,2.3270,25,'outside'),
point('concorde','Place de la Concorde','Praça da Concórdia',48.8656,2.3211,15,'outside'),
point('champs','Champs-Élysées','Champs-Élysées',48.8698,2.3076,35,'outside'),
point('arc','Arc de Triomphe','Arco do Triunfo',48.8738,2.2950,30,'ticket','https://www.paris-arc-de-triomphe.fr/')]),
day('Eiffel Tower & Left Bank','Torre Eiffel e margem esquerda',[
point('trocadero','Trocadéro','Trocadéro',48.8629,2.2870,20,'outside'),
point('eiffel','Eiffel Tower','Torre Eiffel',48.8584,2.2945,65,'ticket','https://www.toureiffel.paris/'),
point('champmars','Champ de Mars','Campo de Marte',48.8561,2.2988,20,'outside'),
point('rodin','Rodin Museum','Museu Rodin',48.8554,2.3157,60,'ticket','https://www.musee-rodin.fr/'),
point('invalides','Les Invalides','Les Invalides',48.8550,2.3126,60,'ticket','https://www.musee-armee.fr/'),
point('orsay','Musée d’Orsay','Museu d’Orsay',48.8600,2.3266,85,'ticket','https://www.musee-orsay.fr/'),
point('germain','Saint-Germain-des-Prés','Saint-Germain-des-Prés',48.8539,2.3330,20,'outside'),
point('luxembourg','Luxembourg Gardens','Jardim do Luxemburgo',48.8462,2.3372,25,'outside'),
point('pantheon','Panthéon','Panteão',48.8462,2.3461,35,'ticket','https://www.paris-pantheon.fr/')])]},
london:{en:'London',pt:'Londres',country:'United Kingdom',source:'https://www.visitlondon.com/things-to-do/london-areas/westminster',currency:'GBP',days:[
day('Westminster & West End','Westminster e West End',[
point('buckingham','Buckingham Palace (outside)','Palácio de Buckingham (exterior)',51.5014,-0.1419,30,'outside','https://www.rct.uk/'),
point('stjames','St James’s Park','St James’s Park',51.5025,-0.1348,25,'outside'),
point('abbey','Westminster Abbey','Abadia de Westminster',51.4993,-0.1273,75,'ticket','https://www.westminster-abbey.org/'),
point('ben','Big Ben & Parliament','Big Ben e Parlamento',51.5007,-0.1246,25,'outside'),
point('eye','London Eye','London Eye',51.5033,-0.1196,45,'ticket','https://www.londoneye.com/'),
point('horse','Horse Guards Parade','Horse Guards Parade',51.5048,-0.1274,15,'outside'),
point('trafalgar','Trafalgar Square','Trafalgar Square',51.5080,-0.1281,20,'outside'),
point('national','National Gallery','National Gallery',51.5089,-0.1283,65,'optional','https://www.nationalgallery.org.uk/'),
point('covent','Covent Garden','Covent Garden',51.5117,-0.1240,30,'outside')]),
day('City of London & South Bank','City de Londres e South Bank',[
point('paul','St Paul’s Cathedral','Catedral de São Paulo',51.5138,-0.0984,55,'ticket','https://www.stpauls.co.uk/'),
point('millennium','Millennium Bridge','Millennium Bridge',51.5100,-0.0985,15,'outside'),
point('tate','Tate Modern','Tate Modern',51.5076,-0.0994,70,'optional','https://www.tate.org.uk/'),
point('globe','Shakespeare’s Globe (outside)','Globe de Shakespeare (exterior)',51.5081,-0.0972,20,'outside'),
point('borough','Borough Market','Borough Market',51.5054,-0.0911,40,'outside'),
point('southwark','Southwark Cathedral','Catedral de Southwark',51.5060,-0.0898,25,'optional','https://cathedral.southwark.anglican.org/'),
point('bridge','Tower Bridge','Tower Bridge',51.5055,-0.0754,35,'ticket','https://www.towerbridge.org.uk/'),
point('tower','Tower of London','Torre de Londres',51.5081,-0.0759,105,'ticket','https://www.hrp.org.uk/tower-of-london/'),
point('sky','Sky Garden','Sky Garden',51.5114,-0.0835,40,'optional','https://skygarden.london/')])]}
};
