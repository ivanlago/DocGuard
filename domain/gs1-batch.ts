const separator = String.fromCharCode(29);
const identifiers = {
  "01": {length:14, numeric:true}, "10": {length:20, numeric:false},
  "11": {length:6, numeric:true}, "15": {length:6, numeric:true},
  "17": {length:6, numeric:true}, "21": {length:20, numeric:false},
} as const;

type Identifier = keyof typeof identifiers;

function supported(value:string): value is Identifier {
  return Object.hasOwn(identifiers,value);
}

function displayDate(value:string | undefined) {
  if (!value) return null;
  const year = value.slice(0,2);
  const month = value.slice(2,4);
  const day = value.slice(4,6);
  const date = new Date(Date.UTC(2000+Number(year),Number(month)-1,Number(day) || 1));
  if (date.getUTCMonth() !== Number(month)-1 || date.getUTCFullYear() !== 2000+Number(year)) return null;
  return day === "00" ? `${month}/${year}` : `${day}/${month}/${year}`;
}

export function readGs1Batch(input:string) {
  let encoded = input.trim();
  if (!encoded || encoded.length > 240) return null;
  if (encoded.startsWith("]d2")) encoded = encoded.slice(3);
  const fields = new Map<Identifier,string>();
  const printed = encoded.startsWith("(");
  while (encoded.length) {
    const prefix = printed ? /^\((\d{2})\)/.exec(encoded) : /^(\d{2})/.exec(encoded);
    if (!prefix || !supported(prefix[1]) || fields.has(prefix[1])) return null;
    const identifier = prefix[1];
    const format = identifiers[identifier];
    encoded = encoded.slice(prefix[0].length);
    const delimiter = encoded.indexOf(printed ? "(" : separator);
    const length = printed || !format.numeric ? (delimiter < 0 ? encoded.length : delimiter) : format.length;
    const value = encoded.slice(0,length);
    if (format.numeric ? value.length !== format.length || !/^\d+$/.test(value) :
      !value || value.length > format.length || !/^[\x21-\x7e]+$/.test(value)) return null;
    fields.set(identifier,value);
    encoded = encoded.slice(length);
    if (!printed && encoded.startsWith(separator)) encoded = encoded.slice(1);
  }
  const gtin = fields.get("01");
  if (gtin) {
    const checksum = [...gtin.slice(0,-1)].reduce((sum,digit,index) => sum+Number(digit)*(index%2 === 0 ? 3 : 1),0);
    if ((10-checksum%10)%10 !== Number(gtin.at(-1))) return null;
  }
  const manufacture = displayDate(fields.get("11"));
  const expiry = displayDate(fields.get("17"));
  const batch = fields.get("10") ?? null;
  if ((fields.has("11") && !manufacture) || (fields.has("17") && !expiry) || (!gtin && !batch && !manufacture && !expiry)) return null;
  return {gtin:gtin ?? null,batch,manufacture,expiry};
}
