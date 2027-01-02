// Products observed on 2 Jan 2027 in our official Tiqets/Travelpayouts widget.
// Not live inventory. Preserve the observed affiliate URL's campaign parameters.
const cities={
 lisbon:{q:'currency=USD&partner=travelpayouts.com&tq_campaign=33c3aafc71f84f4fa8fd19c9e-834653&widget_vf=DiscoveryWidget_cRLpeBqhn3gRa1og6ejTO&utm_campaign=travelpayouts.com&utm_source=6797c85593ac9a391d1ba8389ef1a57536f8afc3&utm_content=discovery_widget&utm_medium=affiliate',products:[
 ['Lisboa Card','Lisboa Card','lisbon-attractions-c76528/tickets-for-lisbon-card-p974847/','pass'],
 ['Pena Palace and Park (Sintra)','Palácio e Parque da Pena (Sintra)','sintra-attractions-c76496/tickets-for-national-palace-of-pena-park-entry-ticket-p1120392/','ticket'],
 ['Lisbon Oceanarium','Oceanário de Lisboa','lisbon-attractions-c76528/tickets-for-oceanario-de-lisboa-p975260/','ticket'],
 ['Jerónimos Monastery','Mosteiro dos Jerónimos','lisbon-attractions-c76528/tickets-for-jeronimos-monastery-entry-p1012358/','ticket']]},
 porto:{q:'currency=USD&partner=travelpayouts.com&tq_campaign=07c4db48639745c39915c4915-834653&widget_vf=DiscoveryWidget_EdihORFOwcWTQ4RB7kesQ&utm_campaign=travelpayouts.com&utm_source=b92d113e9650cf8be0642fb1ffcc4ce27d4460c7&utm_content=discovery_widget&utm_medium=affiliate',products:[
 ['Porto Cathedral','Sé do Porto','porto-attractions-c76573/tickets-for-cathedral-of-porto-p1014937/','ticket'],
 ['SEA LIFE Porto','SEA LIFE Porto','porto-attractions-c76573/tickets-for-sea-life-porto-p975453/','ticket'],
 ['Clérigos Tower & Museum','Torre e Museu dos Clérigos','porto-attractions-c76573/tickets-for-clerigos-tower-museum-entry-p1087070/','ticket'],
 ['Santo Inácio Zoo (Avintes)','Zoo Santo Inácio (Avintes)','avintes-attractions-c115026/tickets-for-zoo-santo-inacio-skip-the-line-p976209/','ticket']]},
 rome:{q:'currency=USD&partner=travelpayouts.com&tq_campaign=5821c0ec53e842709891524eb-834653&widget_vf=DiscoveryWidget_tnVFGG7uza8UifBmKh16E&utm_campaign=travelpayouts.com&utm_source=59fc389cb86c33151e91383150b7771e813e9568&utm_content=discovery_widget&utm_medium=affiliate',products:[
 ['Vatican Museums and Sistine Chapel','Museus do Vaticano e Capela Sistina','rome-attractions-c71631/tickets-for-vatican-museums-sistine-chapel-fast-track-ticket-p1111450/','ticket'],
 ['Pantheon','Panteão','rome-attractions-c71631/tickets-for-rome-pantheon-fast-track-ticket-digital-audio-guide-p1141200/','ticket'],
 ['Colosseum and Forum + audio guide','Coliseu e Fórum + audioguia','rome-attractions-c71631/admission-colosseum-roman-forum-audio-guide-p1111515/','bundle'],
 ['Colosseum, Forum and Mamertine Prison','Coliseu, Fórum e Prisão Mamertina','rome-attractions-c71631/admission-colosseum-roman-forum-mamertine-prison-audio-guide-p1111404/','bundle']]},
 paris:{q:'currency=USD&partner=travelpayouts.com&tq_campaign=5a0422ae0dcc41e0a39371890-834653&widget_vf=DiscoveryWidget_jy36dtrR6HwvkdsPEXcFu&utm_campaign=travelpayouts.com&utm_source=ba6c9898197b345852982c4f3b00802db654fed8&utm_content=discovery_widget&utm_medium=affiliate',products:[
 ['Seine cruise','Cruzeiro no Sena','things-to-do-in-paris-c66746/tickets-for-seine-river-cruise-by-bateaux-mouches-p982823/','experience'],
 ['Disneyland Paris (Marne-la-Vallée)','Disneyland Paris (Marne-la-Vallée)','marne-la-vallee-attractions-c702/tickets-for-disneyland-paris-admission-p1111509/','ticket'],
 ['Bourse de Commerce – Pinault Collection','Bourse de Commerce – Coleção Pinault','things-to-do-in-paris-c66746/tickets-for-bourse-de-commerce-pinault-collection-timed-entrance-p1033590/','ticket']]},
 london:{q:'currency=USD&partner=travelpayouts.com&tq_campaign=f03d264aa9a848bc9ec0299ed-834653&widget_vf=DiscoveryWidget_mMi09YR1ex3qbgg9SVnYV&utm_campaign=travelpayouts.com&utm_source=fa400104d6b4ead986e3efe404f8c3e5605020ab&utm_content=discovery_widget&utm_medium=affiliate',products:[
 ['Kew Gardens','Kew Gardens','london-attractions-c67458/tickets-for-kew-gardens-entry-p974403/','ticket'],
 ['Tower of London and Crown Jewels','Torre de Londres e Joias da Coroa','london-attractions-c67458/tickets-for-tower-of-london-p974054/','ticket'],
 ['Natural History Museum audio guide app','Audioguia do Museu de História Natural','london-attractions-c67458/tickets-for-natural-history-museum-london-audio-guide-app-p1130292/','audio'],
 ['Madame Tussauds London','Madame Tussauds Londres','london-attractions-c67458/tickets-for-madame-tussauds-london-p975988/','ticket']]},
 barcelona:{q:'currency=USD&partner=travelpayouts.com&tq_campaign=64dec28e091c421388d8caa8d-834653&widget_vf=DiscoveryWidget_Y9PS_ZvxYM2G7SMGaVBCG&utm_campaign=travelpayouts.com&utm_source=03b91c4ad2db3068cf2e082498df6b7bc224bca7&utm_content=discovery_widget&utm_medium=affiliate',products:[
 ['Sagrada Família','Sagrada Família','barcelona-attractions-c66342/tickets-for-sagrada-familia-entry-ticket-p1111400/','ticket'],
 ['Montjuïc cable car','Teleférico de Montjuïc','barcelona-attractions-c66342/tickets-for-montjuic-cable-car-p974032/','experience'],
 ['Park Güell and audio guide','Parque Güell e audioguia','barcelona-attractions-c66342/tickets-for-park-guell-entry-ticket-audio-guide-p1111514/','ticket'],
 ['Casa Batlló','Casa Batlló','barcelona-attractions-c66342/tickets-for-casa-batllo-entry-ticket-p1111363/','ticket']]},
 newyork:{q:'currency=USD&partner=travelpayouts.com&tq_campaign=f897abfde4e54093a355b6f8b-834653&widget_vf=DiscoveryWidget_C6Mlwcqq7bAvDOHjdAnjU&utm_campaign=travelpayouts.com&utm_source=3840477dc07cafc0c208fb232eb4acab0f3db258&utm_content=discovery_widget&utm_medium=affiliate',products:[
 ['Edge NYC','Edge NYC','new-york-attractions-c260932/tickets-for-edge-nyc-entry-p993713/','ticket'],
 ['Museum of Modern Art (MoMA)','Museu de Arte Moderna (MoMA)','new-york-attractions-c260932/tickets-for-the-museum-of-modern-art-skip-the-line-p974081/','ticket'],
 ['American Museum of Natural History','Museu Americano de História Natural','new-york-attractions-c260932/tickets-for-american-museum-of-natural-history-amnh-entry-ticket-p1111440/','ticket']]}
};
export const ticketCards=Object.fromEntries(Object.entries(cities).map(([k,v])=>[k,v.products.map(([en,pt,path,type])=>({en,pt,type,url:'https://www.tiqets.com/en/'+path+'?'+v.q}))]));
