# Check-in Robur

O painel usa a turma escolhida no cadastro e a sede, não a faixa nem a idade. Cada confirmação é um documento imutável em `training_checkins`, identificado por UID, treino e data. O aplicativo só mostra sucesso depois da gravação confirmada no servidor. O horário exibido é o da sede (Bahia/Lisboa). As regras preservam o cadastro e validam identidade, sede, turma e sessão; o horário e as suspensões continuam validados na interface, não são uma prova de presença física.

## Publicação
1. Publique o `firestore.rules` atualizado no mesmo banco nomeado configurado em `firebase.json`.
2. Atualize o aplicativo com esta versão do GitHub.
3. Teste com duas contas, uma adulta e outra juvenil, e com dois atletas na mesma turma confirmando a mesma aula. Teste também uma nova tentativa de confirmar o mesmo treino e uma data diferente.
4. Verifique se a coleção `training_checkins` aparece depois do primeiro check-in.

O cadastro e os documentos antigos não são excluídos. As listas legadas de `confirmedAthletes` ficam preservadas no banco, mas não são consideradas novas confirmações verificadas: registros antigos podem ter sido apenas locais e não têm garantia de data. Não migre automaticamente registros sem validação.

As funções de administração de grade existentes continuam disponíveis. A grade oficial está no projeto; horários não foram alterados.