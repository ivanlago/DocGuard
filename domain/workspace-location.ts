// ISO 3166-1 alpha-2. Store the identifiers and display the localized names.
const countryCodes = (`
AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ
CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR
GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP
KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ
NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ
TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`).trim().split(/\s+/);

const names = new Intl.DisplayNames("pt-BR", {type:"region"});
const collator = new Intl.Collator("pt-BR");

export const defaultWorkspaceCountry = "BR";
export const defaultWorkspaceTimezone = "America/Sao_Paulo";

export const workspaceCountries = countryCodes.map(value => ({value,label:names.of(value) ?? value}))
  .sort((a,b) => collator.compare(a.label,b.label));

const brazilTimezones = [
  ["America/Sao_Paulo", "Brasília e São Paulo"],
  ["America/Bahia", "Salvador"],
  ["America/Recife", "Recife"],
  ["America/Fortaleza", "Fortaleza"],
  ["America/Maceio", "Maceió"],
  ["America/Araguaina", "Araguaína"],
  ["America/Belem", "Belém"],
  ["America/Santarem", "Santarém"],
  ["America/Campo_Grande", "Campo Grande"],
  ["America/Cuiaba", "Cuiabá"],
  ["America/Manaus", "Manaus"],
  ["America/Porto_Velho", "Porto Velho"],
  ["America/Boa_Vista", "Boa Vista"],
  ["America/Rio_Branco", "Rio Branco"],
  ["America/Eirunepe", "Eirunepé"],
  ["America/Noronha", "Fernando de Noronha"],
];

const brazilIds = new Set(brazilTimezones.map(([value]) => value));
const timezones = Intl.supportedValuesOf("timeZone");
const regionNames: Record<string,string> = {
  Africa:"África", America:"Américas", Antarctica:"Antártida", Arctic:"Ártico", Asia:"Ásia", Atlantic:"Atlântico",
  Australia:"Austrália", Europe:"Europa", Indian:"Oceano Índico", Pacific:"Pacífico",
};

export const workspaceTimezoneGroups = [
  {label:"Brasil", options:brazilTimezones.map(([value,label]) => ({value,label}))},
  ...Object.entries(regionNames).map(([region,label]) => ({label, options:timezones
    .filter(value => value.startsWith(region + "/") && !brazilIds.has(value))
    .map(value => ({value,label:value.slice(region.length + 1).split("/").reverse().join(" — ").replaceAll("_"," ")}))
    .sort((a,b) => collator.compare(a.label,b.label))})),
  {label:"Outros",options:[{value:"UTC",label:"Tempo Universal Coordenado (UTC)"}]},
];
