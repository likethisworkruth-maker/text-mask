export type MaskLabel =
  | "PERSON"
  | "ORG"
  | "LOC"
  | "FAC"
  | "PROJECT"
  | "PRODUCT"
  | "EMAIL"
  | "PHONE"
  | "URL"
  | "POSTAL_CODE"
  | "DATE"
  | "MONEY"
  | "IP_ADDRESS"
  | "ID"
  | "PROPER_NOUN"
  | "UNKNOWN";

export type DetectionSource =
  | "regex"
  | "user_dict"
  | "kuromoji";

export type DetectionSpan = {
  start: number;
  end: number;
  text: string;
  label: MaskLabel;
  source: DetectionSource;
};

export type MaskedEntity = {
  original: string;
  placeholder: string;
  label: MaskLabel;
  source: DetectionSource;
};

export type MaskResult = {
  maskedText: string;
  entities: MaskedEntity[];
  spans: DetectionSpan[];
};

export type UserDictionary = string[];

export interface DictionaryStorage {
  load(): Promise<UserDictionary>;
  save(dict: UserDictionary): Promise<boolean>;
}
