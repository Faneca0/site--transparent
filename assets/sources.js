// Curated official sources; reference links, not fetched legal evidence.
const DR='https://diariodarepublica.pt/dr/legislacao-consolidada/';
const general=[['Regime das cláusulas contratuais gerais — DL 446/85',DR+'decreto-lei/1985-34436475']];
const consumer=[['Direitos dos consumidores — Diretiva 93/13/CEE','https://eur-lex.europa.eu/legal-content/PT/TXT/?uri=CELEX%3A31993L0013'],['Contratos à distância — informação pré-contratual',DR+'decreto-lei/2014-73222992-73219272']];
const specific={
 telecom:[['Lei das Comunicações Eletrónicas',DR+'lei/2022-187527517'],['ANACOM','https://www.anacom.pt/']],
 employment:[['Código do Trabalho',DR+'lei/2009-34546475'],['ACT','https://portal.act.gov.pt/']],
 rental:[['Código Civil — arrendamento',DR+'decreto-lei/1966-34509075-49875075']],
 insurance:[['Regime Jurídico do Contrato de Seguro',DR+'decreto-lei/2008-34457275']],
 credit:[['Banco de Portugal','https://www.bportugal.pt/']],
 energy:[['ERSE','https://www.erse.pt/']]
};
export function sourcesFor(jurisdiction,category){if(jurisdiction==='PT')return [...(specific[category]||[]),...general,...(category==='employment'||category==='business'?[]:consumer),['Diário da República','https://diariodarepublica.pt/']];if(['ES','FR','DE','IT'].includes(jurisdiction))return [['EUR-Lex','https://eur-lex.europa.eu/']];if(jurisdiction==='GB')return [['UK Legislation','https://www.legislation.gov.uk/']];if(jurisdiction==='US')return [['GovInfo — federal law','https://www.govinfo.gov/']];return [];}
