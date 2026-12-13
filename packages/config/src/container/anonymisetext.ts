/**
 * Blanking a person's and a remote's identifying values in text Logitech or a remote wrote: JSON, XML, the lines of a
 * recorded exchange and a remote's own file of names and values. `anonymise.ts` beside this chooses which of these a
 * file is and checks the result still reads; this module is the part that finds a value by the field it sits in.
 *
 * **What is blanked is decided, and this list is that decision written down**: a remote's serial, a person's names,
 * e-mail addresses, account numbers and ids, user ids, cookies and login or auth tokens, and beside those a session's
 * ids, a person's postal code and birth date, and the ids a remote, its radio or its account record is known by, a
 * Bluetooth address among them. A device's `Address` is not here: our own records use the same word for a place in a
 * remote's memory, which a test reads. Everything else stays as it
 * is, device and activity names above all, since those are what a test of a configuration reads. So the list is of
 * field names, never of values, and a field outside it is kept even when it looks personal; widening it is a decision
 * of its own and not something to do on the way past.
 *
 * **A field is matched by its name with case and punctuation folded away**, because the same field is written
 * `AccountId`, `AccountId-`, `accountId` and `account_id` by different parts of Logitech's software, `serial_number` by
 * a remote and `SerialNumber` by the service, and `e-mail` by a person. Three fields are known by where they sit rather
 * than by name alone: `name` and `displayName` in an object that is plainly a person, an `Id` directly inside an
 * account, and `account` or `household` when they hold a number or a text rather than an object. In a text that is not
 * JSON, an account's number and a serial are also known as a step of an address, `/Account/<number>/`.
 *
 * **A blanked value keeps its type**, so a reader that expects a number or the digits of one still reads: digits become
 * `0`, any other text becomes empty, and a value that is an object, such as the service's
 * `{ "__type": ..., "IsPersisted": true, "Value": 123 }` for an account id, has its numbers and text blanked and its
 * `__type` and its booleans kept, since those say what the value is and not whose.
 *
 * **A blanked value is also blanked where it recurs in the same file**, an account number inside a document's address
 * or an e-mail address inside a request's query, with the same replacement, so the places that must agree still agree.
 * A person's name is the exception: a device called after its owner keeps its name, which is the decision, and the
 * check against the known values in `knownvalues.ts` is what says when a name survived there.
 */

/** The groups the decision names, which is how a blanked field is reported. */
export type BlankedGroup =
  | 'serial'
  | 'name'
  | 'email'
  | 'account'
  | 'cookie'
  | 'token'
  | 'personal'
  | 'identity';

/**
 * Every field blanked, by its folded name, with its group.
 *
 * The names are those found in Logitech's compiles, its service's replies, the Harmony Touch's documents, its system
 * information file and the recorded exchanges with it, read off what those files hold. The two API keys Logitech's
 * client sends in a request's headers are here as tokens: a key that lets a client in is a login credential in all
 * but name, and one never belongs in a public repository.
 */
const BLANKED_FIELDS: ReadonlyMap<string, BlankedGroup> = new Map<string, BlankedGroup>([
  // A remote's serial, as the remote, the service and the account each write it.
  ['serial', 'serial'],
  ['serialnumber', 'serial'],
  ['serialno', 'serial'],
  ['logitechserial', 'serial'],
  ['computedproductserial', 'serial'],
  ['productserial', 'serial'],
  // A person's names. A bare `name` is not here: it is what every device and activity is called by. It is blanked
  // only inside an object that is plainly a person, `PERSON_FIELDS` below.
  ['firstname', 'name'],
  ['lastname', 'name'],
  ['middlename', 'name'],
  ['givenname', 'name'],
  ['familyname', 'name'],
  ['fullname', 'name'],
  ['nickname', 'name'],
  ['username', 'name'],
  // E-mail addresses, the service's anonymised one included, since it is still derived from the address.
  ['email', 'email'],
  ['emailid', 'email'],
  ['emailaddress', 'email'],
  ['anonymizedemail', 'email'],
  ['anonymisedemail', 'email'],
  // Account numbers and ids, and user ids.
  ['accountid', 'account'],
  ['accountnumber', 'account'],
  ['sourceaccountid', 'account'],
  ['targetaccountid', 'account'],
  ['customerid', 'account'],
  ['householdid', 'account'],
  ['userid', 'account'],
  ['encrypteduserid', 'account'],
  ['userkey', 'account'],
  ['installerid', 'account'],
  // Cookies.
  ['cookie', 'cookie'],
  ['setcookie', 'cookie'],
  // Login and auth tokens, a password field, and the keys a client signs its requests with.
  ['authtoken', 'token'],
  ['userauthtoken', 'token'],
  ['accesstoken', 'token'],
  ['idtoken', 'token'],
  ['refreshtoken', 'token'],
  ['emailtoken', 'token'],
  ['sessiontoken', 'token'],
  ['authorization', 'token'],
  ['token', 'token'],
  ['tokens', 'token'],
  ['password', 'token'],
  ['apikey', 'token'],
  ['xapikey', 'token'],
  ['logitechapikey', 'token'],
  ['logitechsuskey', 'token'],
  ['clientsecret', 'token'],
  // A sign in's session, which is a token in all but name.
  ['sessionid', 'token'],
  ['qsid', 'token'],
  ['contentprofilekey', 'token'],
  // A person's details beyond the name: where they live and when they were born.
  ['zipcode', 'personal'],
  ['postalcode', 'personal'],
  ['birthdate', 'personal'],
  ['dateofbirth', 'personal'],
  // What identifies one remote, its radio or its account record as surely as a serial does: the Bluetooth address, the
  // radio ids the Harmony Touch and its hub pair by, and the ids the service files a remote under.
  ['btaddress', 'identity'],
  ['rfid', 'identity'],
  ['donglerfid', 'identity'],
  ['equadid', 'identity'],
  ['jabberid', 'identity'],
  ['remoteid', 'identity'],
  ['activeremoteid', 'identity'],
  ['globalremoteid', 'identity'],
]);

/**
 * Fields whose presence makes an object a person: a sign-in service's description of its user, or the service's
 * account record. In such an object `name` and `displayName` are the person's name and not a device's.
 */
const PERSON_FIELDS: ReadonlySet<string> = new Set([
  'firstname',
  'lastname',
  'givenname',
  'familyname',
  'nickname',
  'username',
  'email',
]);

/** The fields that name the person in an object `PERSON_FIELDS` marks as one. */
const PERSON_NAME_FIELDS: ReadonlySet<string> = new Set(['name', 'displayname']);

/** The field the service names a value's type by, which says what the value is and never whose it is. */
const TYPE_FIELD = '__type';

/**
 * How short a value may be and still be looked for elsewhere in the file. A user id of `1` recurs everywhere and means
 * nothing there; five characters is shorter than any account number, address or serial read.
 */
const SHORTEST_CARRIED = 5;

/** A field name with case and punctuation folded away, the form `BLANKED_FIELDS` is keyed by. */
export function foldedField(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** The group a field is blanked as, or undefined for a field that is kept. */
export function blankedGroupOf(name: string): BlankedGroup | undefined {
  return BLANKED_FIELDS.get(foldedField(name));
}

/** What a run of blanking found: the fields by name with a count of values, and the values to look for elsewhere. */
export class Blanking {

  /** Values blanked, by the field name as the file writes it, so a report can say which fields held something. */
  readonly fields = new Map<string, number>();

  /** Values worth blanking where they recur in the same file, each with what it becomes. */
  readonly carried = new Map<string, string>();

  /** Count one blanked value under its field, and remember it to look for elsewhere unless it is a person's name. */
  note(
    field: string,
    value: string,
    group: BlankedGroup,
  ): void {

    this.fields.set(field, (this.fields.get(field) ?? 0) + 1);

    const trimmed = value.trim();

    if (group !== 'name' && trimmed.length >= SHORTEST_CARRIED) this.carried.set(trimmed, blankText(trimmed));

  }

  /** Count values blanked by some other rule, such as an identity block, under a name a report can show. */
  count(field: string, times = 1): void {
    if (times > 0) this.fields.set(field, (this.fields.get(field) ?? 0) + times);
  }

}

/**
 * What a blanked value becomes: `0` for digits, so an account number is still a whole number where a reader asks for
 * one, and nothing for anything else.
 */
export function blankText(value: string): string {
  return /^\s*\d+\s*$/.test(value) ? '0' : '';
}

/** One change to a text: the span it replaces and what goes there. */
interface Edit {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** A text with its edits applied, from the last to the first so the earlier spans keep their offsets. */
function applied(text: string, edits: readonly Edit[]): string {

  let out = text;
  const ordered = [...edits].sort((a, b) => b.start - a.start);

  for (const edit of ordered) out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);

  return out;

}

/** What a value inherits from the field it sits in. */
interface Place {
  /** The field's name as written, undefined for an array item or the top. */
  readonly field: string | undefined;
  /** The group it is blanked as, when it is. */
  readonly group: BlankedGroup | undefined;
  /**
   * The folded name of the field a kept value sits in, which an object passes to its own members, and an array to
   * its items: so the `Id` of an object in `Accounts` is known to be an account's.
   */
  readonly container?: string;
  /** Blanked when it is a number or a text, and walked as a kept value when it is an object or an array. */
  readonly leafOnly?: boolean;
}

const KEPT: Place = { field: undefined, group: undefined };

/**
 * Fields that hold an account's number when their value is a number or a text, and whose value can also be an object
 * describing the account, the household or its devices, which is walked as any other: a recorded exchange writes
 * `"account": "..."` and a reply of the service `"Account": { ... }`.
 */
const ACCOUNT_LEAVES: ReadonlySet<string> = new Set(['account', 'household']);

/**
 * Fields whose objects are accounts, by their folded name, so that an `Id` directly inside one is an account's id:
 * `Accounts`, `ParentAccount`, and a reply's own record of the account, `GetMyAccountResult`.
 */
const ACCOUNT_CONTAINER = /accounts?(result)?$/;

/** A text that is not JSON where JSON was expected. */
export class JsonTextError extends Error {}

/**
 * Blank the fields of one JSON text **in place**: the text is walked token by token and only the values blanked are
 * rewritten, so spacing, key order, number forms and escapes elsewhere stay byte for byte, and a document compared
 * whole with what a remote holds still compares.
 *
 * A string that itself holds JSON, as a recorded exchange carries a document inside a field, is blanked the same way
 * inside and written back; a string that holds a request's query has its query blanked, `blankLine`.
 */
export function blankJson(text: string, blanking: Blanking): string {

  const walker = new JsonWalker(text, blanking);

  walker.document();

  return applied(text, walker.edits);

}

/** The walk `blankJson` makes: a recursive descent over the text that records an edit for each value it blanks. */
class JsonWalker {

  readonly text: string;
  readonly blanking: Blanking;
  readonly edits: Edit[] = [];
  at = 0;

  constructor(text: string, blanking: Blanking) {
    this.text = text;
    this.blanking = blanking;
  }

  document(): void {

    this.space();
    this.value(KEPT, true);
    this.space();

    if (this.at !== this.text.length) throw new JsonTextError(`text after the JSON value at ${this.at}`);

  }

  space(): void {
    while (this.at < this.text.length && /\s/.test(this.text[this.at]!)) this.at += 1;
  }

  /**
   * One value. `record` is false on the first of an object's two passes, which only learns its field names so that
   * an object can be known as a person before any of its values is blanked.
   */
  value(place: Place, record: boolean): void {

    const c = this.text[this.at];

    // A field that is an account's number only as a leaf is walked as kept when it holds an object or an array.
    if (place.leafOnly === true && (c === '{' || c === '[')) {
      place = { ...KEPT, container: foldedField(place.field ?? '') };
    }

    if (c === '{') this.object(place, record);
    else if (c === '[') this.array(place, record);
    else if (c === '"') this.string(place, record);
    else this.literal(place, record);

  }

  object(place: Place, record: boolean): void {

    const start = this.at;
    const fields = this.members(place, false);

    if (!record) return;

    // The second pass, now that the object's own field names say whether it is a person.
    const person = fields.some((name) => PERSON_FIELDS.has(foldedField(name)));

    this.at = start;
    this.members(place, true, person);

  }

  /** Walk an object's members, returning their names; values are recorded only when `record` is set. */
  members(
    place: Place,
    record: boolean,
    person = false,
  ): string[] {

    const names: string[] = [];

    this.at += 1;
    this.space();

    if (this.text[this.at] === '}') {
      this.at += 1;
      return names;
    }

    for (;;) {

      this.space();

      const name = this.stringToken();

      names.push(name);
      this.space();
      this.expect(':');
      this.space();
      // The service's name for a value's type, `AccountId:#Logitech...`, is a type and never a value, so it is walked
      // and not touched.
      this.value(this.placeOf(name, place, person), record && name !== TYPE_FIELD);
      this.space();

      if (this.text[this.at] === ',') {
        this.at += 1;
        continue;
      }

      this.expect('}');

      return names;

    }

  }

  /**
   * Where a member's value sits: under a blanked field of its own, inside one, or kept. Inside a blanked field every
   * number and text is blanked but the field naming the value's type.
   */
  placeOf(
    name: string,
    parent: Place,
    person: boolean,
  ): Place {

    if (parent.group !== undefined) {
      return name === TYPE_FIELD ? KEPT : { field: parent.field, group: parent.group };
    }

    const folded = foldedField(name);

    if (ACCOUNT_LEAVES.has(folded)) return { field: name, group: 'account', leafOnly: true };

    if (folded === 'id' && ACCOUNT_CONTAINER.test(parent.container ?? '')) return { field: name, group: 'account' };

    const group = BLANKED_FIELDS.get(folded) ?? (person && PERSON_NAME_FIELDS.has(folded) ? 'name' : undefined);

    return group === undefined ? { ...KEPT, container: folded } : { field: name, group };

  }

  array(place: Place, record: boolean): void {

    this.at += 1;
    this.space();

    if (this.text[this.at] === ']') {
      this.at += 1;
      return;
    }

    for (;;) {

      this.space();
      this.value(place, record);
      this.space();

      if (this.text[this.at] === ',') {
        this.at += 1;
        continue;
      }

      this.expect(']');

      return;

    }

  }

  /** A string token's text, decoded; the walker stands after its closing quote. */
  stringToken(): string {

    const start = this.at;

    if (this.text[this.at] !== '"') throw new JsonTextError(`a string expected at ${this.at}`);

    this.at += 1;

    while (this.at < this.text.length && this.text[this.at] !== '"') this.at += this.text[this.at] === '\\' ? 2 : 1;

    if (this.at >= this.text.length) throw new JsonTextError(`a string not closed, from ${start}`);

    this.at += 1;

    // The parser's own message quotes the text it failed on, which can be a value this exists to keep out of sight,
    // so its refusal is replaced by one that says where and not what.
    try {
      return JSON.parse(this.text.slice(start, this.at)) as string;
    } catch {
      throw new JsonTextError(`a string that is not well formed JSON at ${start}`);
    }

  }

  string(place: Place, record: boolean): void {

    const start = this.at;
    const decoded = this.stringToken();

    if (!record) return;

    if (place.group !== undefined) {
      this.blank(start, decoded, place);
      return;
    }

    // A string that carries a text of its own, a document or a query, is blanked inside and written back only when
    // something in it changed, so an untouched string keeps the escapes it was written with.
    const inner = blankEmbedded(decoded, this.blanking);

    if (inner !== decoded) this.edits.push({ start, end: this.at, text: JSON.stringify(inner) });

  }

  literal(place: Place, record: boolean): void {

    const start = this.at;

    while (this.at < this.text.length && !/[\s,\]}]/.test(this.text[this.at]!)) this.at += 1;

    const token = this.text.slice(start, this.at);

    if (!/^(-?\d+(\.\d+)?([eE][+-]?\d+)?|true|false|null)$/.test(token)) {
      throw new JsonTextError(`not a JSON value at ${start}`);
    }

    // A number under a blanked field becomes 0; true, false and null say nothing about whom and stay.
    if (record && place.group !== undefined && /^-?\d/.test(token)) {
      this.blanking.note(place.field ?? '', token, place.group);
      if (token !== '0') this.edits.push({ start, end: this.at, text: '0' });
    }

  }

  /** Blank a string token that sits under a blanked field. */
  blank(
    start: number,
    decoded: string,
    place: Place,
  ): void {

    // An empty value carries nothing and is left as written, so blanking a file twice changes nothing the second time.
    if (decoded === '' || decoded === '0') return;

    this.blanking.note(place.field ?? '', decoded, place.group!);
    this.edits.push({ start, end: this.at, text: JSON.stringify(blankText(decoded)) });

  }

  expect(c: string): void {
    if (this.text[this.at] !== c) throw new JsonTextError(`'${c}' expected at ${this.at}`);
    this.at += 1;
  }

}

/** Whether a text is one JSON value, which is what a nested document and a whole JSON file have to be. */
export function isJson(text: string): boolean {

  const trimmed = text.trim();

  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return false;

  try {
    JSON.parse(trimmed);
    return true;
  } catch {
    return false;
  }

}

/**
 * A line of a recorded exchange that is a word, a comma and a JSON value: how the Harmony Touch answers a request,
 * `Response,{...}`, and how a recording keeps what was sent.
 */
const PREFIXED_JSON = /^([\w.-]+,)(\s*[{[][\s\S]*)$/;

/**
 * Blank a text that sits inside a string or makes a line: a JSON document, a prefixed one, or a text with a query.
 * `headers` is set for a line of a recording, where `Cookie: ...` is a header; inside a JSON string it is not looked
 * for, since a device may be called anything, a word and a colon included.
 */
function blankEmbedded(
  text: string,
  blanking: Blanking,
  headers = false,
): string {

  if (isJson(text)) return blankJson(text, blanking);

  const prefixed = PREFIXED_JSON.exec(text);

  if (prefixed !== null && isJson(prefixed[2]!)) return prefixed[1]! + blankJson(prefixed[2]!, blanking);

  return blankLine(text, blanking, headers);

}

/** Whether a line is a word, a comma and a JSON value, the form `PREFIXED_JSON` describes. */
export function isPrefixedJson(line: string): boolean {

  const prefixed = PREFIXED_JSON.exec(line);

  return prefixed !== null && isJson(prefixed[2]!);

}

/** Blank a line that is JSON or prefixed JSON as such, and any other line's queries and headers. */
export function blankRecordedLine(line: string, blanking: Blanking): string {
  return blankEmbedded(line, blanking, true);
}

/** A query's parameter: its separator, its name and its value, up to the next separator or the end of a word. */
const QUERY_PARAMETER = /([?&;])([^=&?#\s"'<>;]+)=([^&#\s"'<>;]*)/g;

/**
 * An account's number as a step of an address, `harmony://Account/<number>/DeviceList` or `/household/<id>/`: how
 * the Harmony Touch names the documents it hands up and the service an account's records, with its slashes as they
 * are, escaped for JSON or percent encoded. The step must hold a digit, so a word such as `profile` after `/accounts/`
 * is kept. Blanked as an account number wherever an address is, since the file it sits in need not state the number
 * in a field of its own.
 */
const ACCOUNT_IN_ADDRESS =
  /((?:\\?\/|%2F|%5C%2F)+(?:accounts?|households?|users?|userprofiles?|userimages)(?:\\?\/|%2F|%5C%2F)+)((?=[A-Za-z-]*\d)[A-Za-z0-9-]{3,})(?=[/?#&;"'\s\\%_.]|$)/gi;

/**
 * A remote's serial as a step of an address, `.../product/<number>/unit/<serial>/...`, which is how the service names
 * a registered remote.
 */
const SERIAL_IN_ADDRESS = /((?:\\?\/|%2F)units?(?:\\?\/|%2F))([A-Za-z0-9-]{6,})(?=[/?#&;"'\s\\%]|$)/gi;

/**
 * A field written as JSON inside a text that is not itself JSON, as a log line quotes a request's body after its time
 * and level: `"Email":"..."`, `"AccountId":123`, and the same with its quotes escaped one level, `\"Email\":\"...\"`.
 */
const QUOTED_FIELDS: readonly RegExp[] = [
  /("([A-Za-z_][\w-]*)"\s*:\s*)(?:"((?:[^"\\]|\\.)*)"|(-?\d+))/g,
  /(\\"([A-Za-z_][\w-]*)\\"\s*:\s*)(?:\\"((?:[^"\\]|\\[^"])*?)\\"|(-?\d+))/g,
];

/** A blanked field named in prose, `serial number: ...`, as a log line or a printed report states one. */
const NAMED_IN_PROSE = /\b(serial[ _-]?number|e-?mail|account[ _-]?id|user[ _-]?id)(\s*(?::\s+|=\s*))([^\s,;"'\\]+)/gi;

/** A header line, `Name: value`, as a recorded request writes one. */
const HEADER_LINE = /^(\s*)([A-Za-z][\w-]*)(\s*:\s*)(.+)$/;

/**
 * Blank a text that is not a JSON document by every form a field takes in one: an account's number or a serial as a
 * step of an address, a field quoted as JSON inside a log line, a field named in prose, a query's parameter,
 * `?accountId=...`, whose value may itself be a document written as a query value, and, where `headers` is set, a
 * header, `Cookie: ...`.
 */
export function blankLine(
  line: string,
  blanking: Blanking,
  headers = false,
): string {

  const header = headers ? HEADER_LINE.exec(line) : null;
  const headerGroup = header === null ? undefined : blankedGroupOf(header[2]!);

  if (header !== null && headerGroup !== undefined && header[4]!.trim() !== '') {
    blanking.note(header[2]!, header[4]!, headerGroup);
    return header[1]! + header[2]! + header[3]! + blankText(header[4]!);
  }

  let text = line.replace(ACCOUNT_IN_ADDRESS, (whole, before: string, number: string) => {
    blanking.note('account in an address', number, 'account');
    return `${before}${blankText(number)}`;
  });

  text = text.replace(SERIAL_IN_ADDRESS, (whole, before: string, serial: string) => {
    blanking.note('serial in an address', serial, 'serial');
    return before;
  });

  // A whole JSON text is walked by `blankJson`; these find a field quoted inside a text that is not JSON.
  if (!isJson(text)) {

    for (const [level, pattern] of QUOTED_FIELDS.entries()) {

      // The quote the value is written in, plain or escaped once, the same as its name's.
      const quote = level === 0 ? '"' : '\\"';

      text = text.replace(pattern, (whole, key: string, name: string, quoted: string | undefined, number: string | undefined) => {
        const group = blankedGroupOf(name);
        const value = quoted ?? number ?? '';
        if (group === undefined || value === '' || value === '0') return whole;
        blanking.note(name, value, group);
        return quoted === undefined ? `${key}0` : `${key}${quote}${blankText(quoted)}${quote}`;
      });

    }

    text = text.replace(NAMED_IN_PROSE, (whole, name: string, between: string, value: string) => {
      blanking.note(name, value, blankedGroupOf(name) ?? 'serial');
      return `${name}${between}${blankText(value)}`;
    });

  }

  return text.replace(QUERY_PARAMETER, (whole, separator: string, name: string, value: string) => {

    const field = decodedOrAsIs(name);
    const group = blankedGroupOf(field);

    if (group !== undefined) {
      if (value === '' || value === '0') return whole;
      blanking.note(field, decodedOrAsIs(value), group);
      return `${separator}${name}=${blankText(decodedOrAsIs(value))}`;
    }

    // A value that is a document, percent encoded, is blanked inside and encoded again; one nothing was blanked in
    // stays as written, so a query keeps its own encoding wherever it did not change.
    const decoded = decodedOrAsIs(value);
    const inner = blankEmbedded(decoded, blanking);

    return inner === decoded ? whole : `${separator}${name}=${encodeURIComponent(inner)}`;

  });

}

/** A percent encoded text decoded, or as it is where it is not well formed. */
function decodedOrAsIs(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '));
  } catch {
    return text;
  }
}

/** One element in XML whose name is a blanked field, such as a `UserId` element holding a number. */
const XML_ELEMENT = /<([A-Za-z_][\w.-]*)(\s[^>]*)?>([^<]*)<\/\1>/g;

/** A pair of a key and a value written as two elements, as a compile's header writes its parameters. */
const XML_KEY_VALUE = /(<KEY>)([^<]*)(<\/KEY>\s*(?:<[A-Z]+>[^<]*<\/[A-Z]+>\s*)*<VALUE>)([^<]*)(<\/VALUE>)/g;

/** An attribute in XML. */
const XML_ATTRIBUTE = /(\s)([A-Za-z_][\w.:-]*)(\s*=\s*)(['"])([^'"]*)\4/g;

/**
 * Blank an XML text's fields in its three forms: an element named for the field, an attribute named for it, and the
 * key and value pair a compile's header carries its cookie and user id in,
 * `<HEADER><KEY>Cookie</KEY><VALUE>...</VALUE></HEADER>`. A query inside a value, such as a path with its parameters,
 * is blanked too.
 */
export function blankXml(text: string, blanking: Blanking): string {

  const pairs = text.replace(XML_KEY_VALUE, (whole, open: string, key: string, middle: string, value: string, close: string) => {

    const group = blankedGroupOf(key.trim());

    if (group === undefined || value === '' || value === '0') return whole;

    blanking.note(key.trim(), value, group);

    return `${open}${key}${middle}${blankText(value)}${close}`;

  });

  const elements = pairs.replace(XML_ELEMENT, (whole, name: string, attributes: string | undefined, value: string) => {

    const group = blankedGroupOf(name);

    if (group === undefined || value === '' || value === '0') return whole;

    blanking.note(name, value, group);

    return `<${name}${attributes ?? ''}>${blankText(value)}</${name}>`;

  });

  const attributes = elements.replace(XML_ATTRIBUTE, (whole, space: string, name: string, equals: string, quote: string, value: string) => {

    const group = blankedGroupOf(name);

    if (group === undefined || value === '' || value === '0') return whole;

    blanking.note(name, value, group);

    return `${space}${name}${equals}${quote}${blankText(value)}${quote}`;

  });

  return blankLine(attributes, blanking);

}

/**
 * The names a remote's system information file states, a line each, `name value`. Two of these in a text are what make
 * it that file rather than prose that happens to start each line with a word.
 */
const SYSTEM_INFORMATION_FIELDS: ReadonlySet<string> = new Set([
  'skin',
  'usb_product_id',
  'fw_ver',
  'arch',
  'serial_number',
  'status',
  'ram_size',
  'feature',
  'link_hw',
]);

/** A line of a remote's system information file: a name in lower case, then a space and its value, or nothing. */
const SYSTEM_INFORMATION_LINE = /^([a-z_][a-z0-9_]*)(?: (.*))?$/;

/**
 * Whether a text is a remote's system information file, the lines of names and values a Harmony Touch, 300 or 350
 * answers `/sys/sysinfo` with: every line in that form, and at least two of the names such a file states.
 */
export function isSystemInformation(text: string): boolean {

  const lines = text.split('\n').map((line) => line.replace(/\r$/, '')).filter((line) => line.trim() !== '');
  const names = lines.map((line) => SYSTEM_INFORMATION_LINE.exec(line.trim())?.[1]);

  if (lines.length === 0 || names.some((name) => name === undefined)) return false;

  return names.filter((name) => SYSTEM_INFORMATION_FIELDS.has(name!)).length >= 2;

}

/**
 * Blank a system information file's values whose names are blanked fields, `serial_number` above all, leaving each
 * line's name, so the file reads as the same list of names.
 */
export function blankSystemInformation(text: string, blanking: Blanking): string {

  return text.split('\n').map((line) => {

    const ending = line.endsWith('\r') ? '\r' : '';
    const bare = line.slice(0, line.length - ending.length);
    const leading = /^\s*/.exec(bare)![0];
    const match = SYSTEM_INFORMATION_LINE.exec(bare.trim());
    const group = match === null ? undefined : blankedGroupOf(match[1]!);
    const value = match?.[2] ?? '';

    if (match === null || group === undefined || value.trim() === '' || value.trim() === '0') return line;

    blanking.note(match[1]!, value, group);

    // Rebuilt from its parts rather than by replacing the value's text, which could also occur inside the name.
    return `${leading}${match[1]!} ${blankText(value)}${ending}`;

  }).join('\n');

}

/** A character that may stand beside a value without making it part of a longer word or number. */
function standsApart(c: string | undefined): boolean {
  return c === undefined || !/[A-Za-z0-9]/.test(c);
}

/**
 * Blank every value `blanking` carries where it recurs in a text, standing apart from the letters and digits around it,
 * as written, percent encoded and with its slashes escaped as JSON may write them. Returns the text and how many it
 * blanked, which a report counts as the same values found elsewhere.
 */
export function blankRecurring(text: string, blanking: Blanking): { text: string; times: number } {

  let out = text;
  let times = 0;
  // Longest first, so a value that holds a shorter one is blanked whole.
  const values = [...blanking.carried.entries()].sort((a, b) => b[0].length - a[0].length);

  for (const [value, replacement] of values) {

    const forms = new Set([value, encodeURIComponent(value), value.replace(/\//g, '\\/')]);

    for (const form of forms) {

      let from = 0;

      for (;;) {

        const at = out.indexOf(form, from);

        if (at < 0) break;

        if (standsApart(out[at - 1]) && standsApart(out[at + form.length])) {
          out = out.slice(0, at) + replacement + out.slice(at + form.length);
          times += 1;
          from = at + replacement.length;
        } else {
          from = at + 1;
        }

      }

    }

  }

  return { text: out, times };

}
