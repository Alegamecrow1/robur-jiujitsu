# Cadastro Robur — publicação das regras

O cadastro usa Firebase Authentication (Google) e grava em athletes_public e users_private. O documento privado inclui trainingClass e ageCategory. A gravação é atômica, sem login local ou fallback inseguro.

Se aparecer permission-denied, publique firestore.rules no Firestore Database correspondente ao campo firestoreDatabaseId de firebase-applet-config.json. Não substitua as regras por allow read, write: if true.

Alternativa com Firebase CLI, após autenticação com uma conta autorizada:

```sh
firebase deploy --only firestore:rules --project gen-lang-client-0249055778
```

O firebase.json seleciona a base configurada no aplicativo. Antes de publicar, confirme que as regras de produção não contêm alterações administrativas mais recentes. Após publicar, teste uma nova conta Google, escolha faixa cinza e turma adulta, sem selecionar horário. Confirme a reentrada e a turma no check-in.
