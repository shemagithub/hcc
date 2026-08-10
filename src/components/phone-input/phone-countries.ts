import { COUNTRIES, countryCodeToFlag, type Country } from "@/components/country-select/countries";

/** ISO 3166-1 alpha-2 → international dialing prefix (digits only, no +). */
export const DIAL_BY_COUNTRY_CODE: Record<string, string> = {
	AF: "93",
	AX: "358",
	AL: "355",
	DZ: "213",
	AS: "1",
	AD: "376",
	AO: "244",
	AI: "1",
	AQ: "672",
	AG: "1",
	AR: "54",
	AM: "374",
	AW: "297",
	AU: "61",
	AT: "43",
	AZ: "994",
	BS: "1",
	BH: "973",
	BD: "880",
	BB: "1",
	BY: "375",
	BE: "32",
	BZ: "501",
	BJ: "229",
	BM: "1",
	BT: "975",
	BO: "591",
	BQ: "599",
	BA: "387",
	BW: "267",
	BV: "47",
	BR: "55",
	IO: "246",
	BN: "673",
	BG: "359",
	BF: "226",
	BI: "257",
	CV: "238",
	KH: "855",
	CM: "237",
	CA: "1",
	KY: "1",
	CF: "236",
	TD: "235",
	CL: "56",
	CN: "86",
	CX: "61",
	CC: "61",
	CO: "57",
	KM: "269",
	CG: "242",
	CD: "243",
	CK: "682",
	CR: "506",
	CI: "225",
	HR: "385",
	CU: "53",
	CW: "599",
	CY: "357",
	CZ: "420",
	DK: "45",
	DJ: "253",
	DM: "1",
	DO: "1",
	EC: "593",
	EG: "20",
	SV: "503",
	GQ: "240",
	ER: "291",
	EE: "372",
	SZ: "268",
	ET: "251",
	FK: "500",
	FO: "298",
	FJ: "679",
	FI: "358",
	FR: "33",
	GF: "594",
	PF: "689",
	TF: "262",
	GA: "241",
	GM: "220",
	GE: "995",
	DE: "49",
	GH: "233",
	GI: "350",
	GR: "30",
	GL: "299",
	GD: "1",
	GP: "590",
	GU: "1",
	GT: "502",
	GG: "44",
	GN: "224",
	GW: "245",
	GY: "592",
	HT: "509",
	HM: "672",
	VA: "39",
	HN: "504",
	HK: "852",
	HU: "36",
	IS: "354",
	IN: "91",
	ID: "62",
	IR: "98",
	IQ: "964",
	IE: "353",
	IM: "44",
	IL: "972",
	IT: "39",
	JM: "1",
	JP: "81",
	JE: "44",
	JO: "962",
	KZ: "7",
	KE: "254",
	KI: "686",
	KP: "850",
	KR: "82",
	KW: "965",
	KG: "996",
	LA: "856",
	LV: "371",
	LB: "961",
	LS: "266",
	LR: "231",
	LY: "218",
	LI: "423",
	LT: "370",
	LU: "352",
	MO: "853",
	MG: "261",
	MW: "265",
	MY: "60",
	MV: "960",
	ML: "223",
	MT: "356",
	MH: "692",
	MQ: "596",
	MR: "222",
	MU: "230",
	YT: "262",
	MX: "52",
	FM: "691",
	MD: "373",
	MC: "377",
	MN: "976",
	ME: "382",
	MS: "1",
	MA: "212",
	MZ: "258",
	MM: "95",
	NA: "264",
	NR: "674",
	NP: "977",
	NL: "31",
	NC: "687",
	NZ: "64",
	NI: "505",
	NE: "227",
	NG: "234",
	NU: "683",
	NF: "672",
	MK: "389",
	MP: "1",
	NO: "47",
	OM: "968",
	PK: "92",
	PW: "680",
	PS: "970",
	PA: "507",
	PG: "675",
	PY: "595",
	PE: "51",
	PH: "63",
	PN: "64",
	PL: "48",
	PT: "351",
	PR: "1",
	QA: "974",
	RE: "262",
	RO: "40",
	RU: "7",
	RW: "250",
	BL: "590",
	SH: "290",
	KN: "1",
	LC: "1",
	MF: "590",
	PM: "508",
	VC: "1",
	WS: "685",
	SM: "378",
	ST: "239",
	SA: "966",
	SN: "221",
	RS: "381",
	SC: "248",
	SL: "232",
	SG: "65",
	SX: "1",
	SK: "421",
	SI: "386",
	SB: "677",
	SO: "252",
	ZA: "27",
	GS: "500",
	SS: "211",
	ES: "34",
	LK: "94",
	SD: "249",
	SR: "597",
	SJ: "47",
	SE: "46",
	CH: "41",
	SY: "963",
	TW: "886",
	TJ: "992",
	TZ: "255",
	TH: "66",
	TL: "670",
	TG: "228",
	TK: "690",
	TO: "676",
	TT: "1",
	TN: "216",
	TR: "90",
	TM: "993",
	TC: "1",
	TV: "688",
	UG: "256",
	UA: "380",
	AE: "971",
	GB: "44",
	US: "1",
	UM: "1",
	UY: "598",
	UZ: "998",
	VU: "678",
	VE: "58",
	VN: "84",
	VG: "1",
	VI: "1",
	WF: "681",
	EH: "212",
	YE: "967",
	ZM: "260",
	ZW: "263",
};

export interface PhoneCountry extends Country {
	dial: string;
	flag: string;
}

/** Prefer East/Central Africa + common partners first in the picker list. */
const PRIORITY_CODES = [
	"RW",
	"KE",
	"UG",
	"TZ",
	"BI",
	"CD",
	"CG",
	"ZA",
	"NG",
	"GH",
	"ET",
	"SS",
	"AE",
	"US",
	"GB",
	"FR",
	"BE",
	"DE",
	"CN",
	"IN",
];

export const PHONE_COUNTRIES: PhoneCountry[] = (() => {
	const list = COUNTRIES.map((country) => {
		const dial = DIAL_BY_COUNTRY_CODE[country.code];
		if (!dial) return null;
		return {
			...country,
			dial,
			flag: countryCodeToFlag(country.code),
		};
	}).filter(Boolean) as PhoneCountry[];

	const priorityIndex = new Map(PRIORITY_CODES.map((code, index) => [code, index]));
	return list.sort((a, b) => {
		const aPri = priorityIndex.has(a.code) ? priorityIndex.get(a.code)! : 999;
		const bPri = priorityIndex.has(b.code) ? priorityIndex.get(b.code)! : 999;
		if (aPri !== bPri) return aPri - bPri;
		return a.name.localeCompare(b.name);
	});
})();

const BY_CODE = new Map(PHONE_COUNTRIES.map((c) => [c.code, c]));

/** Longest dial prefixes first so +1242 matches BB before +1. */
const DIAL_MATCHERS = [...PHONE_COUNTRIES]
	.map((c) => ({ dial: c.dial, country: c }))
	.sort((a, b) => b.dial.length - a.dial.length);

export const DEFAULT_PHONE_COUNTRY_CODE = "RW";

export function getPhoneCountry(code?: string | null): PhoneCountry {
	if (code && BY_CODE.has(code.toUpperCase())) {
		return BY_CODE.get(code.toUpperCase())!;
	}
	return BY_CODE.get(DEFAULT_PHONE_COUNTRY_CODE)!;
}

export function digitsOnly(value: string): string {
	return String(value || "").replace(/\D/g, "");
}

export function formatInternationalPhone(dial: string, national: string): string {
	const local = digitsOnly(national);
	if (!local) return "";
	return `+${dial}${local}`;
}

export function parsePhoneValue(
	value?: string | null,
	fallbackCountryCode: string = DEFAULT_PHONE_COUNTRY_CODE,
): { countryCode: string; nationalNumber: string } {
	const raw = String(value || "").trim();
	const fallback = getPhoneCountry(fallbackCountryCode);

	if (!raw) {
		return { countryCode: fallback.code, nationalNumber: "" };
	}

	const hasPlus = raw.startsWith("+");
	const digits = digitsOnly(raw);

	if (hasPlus || digits.length > 8) {
		for (const { dial, country } of DIAL_MATCHERS) {
			if (digits.startsWith(dial) && digits.length > dial.length) {
				return {
					countryCode: country.code,
					nationalNumber: digits.slice(dial.length),
				};
			}
		}
	}

	return {
		countryCode: fallback.code,
		nationalNumber: digits,
	};
}
