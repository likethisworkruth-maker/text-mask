declare module 'kuromoji/build/kuromoji' {
  import type {
    IpadicFeatures,
    TokenizerBuilder,
    TokenizerBuilderOption
  } from 'kuromoji';

  export function builder(
    option: TokenizerBuilderOption
  ): TokenizerBuilder<IpadicFeatures>;
}
