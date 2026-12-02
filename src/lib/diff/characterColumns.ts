const WIDE_COLUMNS = 2;

const NON_ASCII = /[\u0080-￿]/;
const SURROGATE_PAIR_START = /[\ud800-\udbff](?=[\udc00-\udfff])/g;
const ZERO_WIDTH = /[\p{Mn}\p{Me}\p{Cf}]/gu;

const EAST_ASIAN_WIDE =
	"[\\u1100-\\u115f\\u2329\\u232a\\u2e80-\\u303e\\u3041-\\ua4cf\\ua960-\\ua97f\\uac00-\\ud7a3\\uf900-\\ufaff\\ufe10-\\ufe19\\ufe30-\\ufe6f\\uff01-\\uff60\\uffe0-\\uffe6\\u{16fe0}-\\u{18d8f}\\u{1aff0}-\\u{1b2ff}\\u{1f200}-\\u{1f2ff}\\u{20000}-\\u{3fffd}]";
const FLAG = "\\p{Regional_Indicator}{2}";
const EMOJI = "\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\\ufe0f";
const JOINED_MARK =
	"[\\p{Mn}\\p{Me}\\p{Emoji_Modifier}\\u1160-\\u11ff\\u{e0020}-\\u{e007f}]";
const JOINED_EMOJI = "\\u200d\\p{Extended_Pictographic}";
const WIDE_CHARACTER = new RegExp(
	`(?:${FLAG}|${EAST_ASIAN_WIDE}|${EMOJI})(?:${JOINED_MARK}|${JOINED_EMOJI})*`,
	"gu",
);

export function isAscii(text: string): boolean {
	return !NON_ASCII.test(text);
}

export function* unbreakableColumns(word: string): Generator<number> {
	let narrowStart = 0;

	for (const { 0: wide, index } of word.matchAll(WIDE_CHARACTER)) {
		if (index > narrowStart) {
			yield narrowColumns(word.slice(narrowStart, index));
		}
		yield WIDE_COLUMNS;
		narrowStart = index + wide.length;
	}

	if (narrowStart < word.length) yield narrowColumns(word.slice(narrowStart));
}

function narrowColumns(text: string): number {
	if (isAscii(text)) return text.length;

	return text.replace(ZERO_WIDTH, "").replace(SURROGATE_PAIR_START, "").length;
}
