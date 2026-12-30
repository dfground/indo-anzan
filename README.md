# インド式暗算(Androidアプリ)

2桁×2桁の掛け算を、インド式の技で暗算できるようになるための練習アプリです。
ネット接続なしで動きます。

## ダウンロード

スマホのブラウザで次のリンクを開くと、最新版のAPKをダウンロードできます。

https://github.com/dfground/indo-anzan/releases/latest/download/indo-anzan.apk

カメラでこのQRコードを読み取っても、同じリンクが開きます。

<img src="docs/latest-apk-qr.png" width="240" alt="最新版APKのQRコード">

## 記録の書き出しと取り込み

最初の画面のいちばん下の「記録の書き出しと取り込み」で、記録を文字として書き出し、取り込めます。
アプリをアンインストールすると記録も消えるので、その前に書き出してください。

## 署名鍵

Settings > Secrets and variables > Actions に次の2つを登録します。登録するまで、mainの最新版APKは作られません。

- `SIGNING_KEYSTORE_BASE64`: keystoreファイルをbase64にした文字列
- `SIGNING_STORE_PASSWORD`

仕様は [CLAUDE.md](CLAUDE.md) にあります。
