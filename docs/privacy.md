# プライバシーポリシー / Privacy Policy

テキストマスク（以下「本ツール」）は、ユーザーのプライバシー保護を最優先事項として設計された日本語テキストマスキングツールです。

## 1. 外部通信の完全な排除
本ツールは、完全なクライアントサイド（ブラウザ内またはローカルアプリケーション内）で動作します。
- ユーザーが入力したテキスト、およびマスキング処理された結果のテキストは、いかなる外部のサーバー、API、クラウド環境にも送信されません。
- 本ツールには、広告配信タグ（Google AdSense等）やアクセス解析ツール（Google Analytics等）は一切埋め込まれていません。
- 本ツールは動作中、外部ネットワークへのリクエストを一切発生させません。

## 2. データの保存について
本ツールは、入力されたテキストやマスクされた結果のテキストを永続化（保存）しません。
- ページをリロード（再読み込み）またはアプリを再起動すると、入力内容およびマスク結果はメモリから即時に消去されます。
- ユーザー自身が編集・追加した「ユーザー辞書（単語リスト）」に限り、以下の方法で永続化されます：
  - **Web版 (GitHub Pages)**: お使いのブラウザの `LocalStorage` に自動保存されます。
  - **デスクトップアプリ版 (Electron)**: PC内のアプリケーション設定フォルダ（`AppData` 等）のローカルファイル（`user_dict.json`）に自動保存されます。
- ユーザー辞書に登録した単語が外部に送信されることは決してありません。

## 3. ソースコードの透明性
本ツールはオープンソースソフトウェア（OSS）として公開されています。すべての検知ルール（正規表現ルール）やソースコードは GitHub で公開されており、誰でも検証・ビルドすることが可能です。

---

## Privacy Policy (English)

Text Mask runs 100% on the client side (inside your browser or local desktop app). 
* **Zero Transmission**: Your text is never sent to any server or API.
* **No Trackers**: Zero analytics, zero ad scripts, and zero third-party CDNs.
* **LocalStorage/Config File Only**: Only the user dictionary terms are persisted locally for convenience. Nothing else is stored.
