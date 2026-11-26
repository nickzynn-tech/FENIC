# FENIC

Plataforma de desafios em sequência, com identidade tecnológica azul e roxa.

## Fluxo dos desafios

O site abre diretamente no primeiro desafio, sem lobby:

1. **O desafio das 15 chaves:** o participante testa as chaves físicas e digita o número correto.
2. **As 20 palavras:** depois de concluir as chaves, uma tela animada faz a transição para o quebra-cabeça; o participante organiza os 20 papéis e digita a frase.
3. **Cifra de César:** após validar a frase, outra animação libera a cifra, que é a etapa final.

O nome FENIC foi removido do cabeçalho superior. A identificação do projeto permanece no título da página e na área inferior do desafio.

## Configuração

Edite `config.js`:

- `keyAnswer`: número da chave correta, inicialmente `11`.
- `puzzleInstruction` e `puzzleAnswer`: instrução e frase correta do quebra-cabeça.
- `caesarEncodedMessage`, `caesarInstruction` e `caesarAnswer`: mensagem codificada, instrução e resposta final da cifra.

As respostas do quebra-cabeça e da cifra estão vazias até os enigmas serem definidos. A validação ignora maiúsculas/minúsculas, acentos e diferenças de pontuação/espaçamento.

## Progresso

O avanço é salvo no `localStorage` do navegador e dispositivo. A versão de progresso foi atualizada para `fenic-progress-v3`, então essa nova ordem começa do desafio das chaves mesmo que exista progresso salvo na versão anterior.

Para reiniciar o progresso durante testes, abra o console do navegador e execute:

```js
localStorage.removeItem("fenic-progress-v3");
location.reload();
```

## Nota de segurança

GitHub Pages é hospedagem estática. As respostas em `config.js` podem ser inspecionadas no navegador. Para validação privada ou compartilhamento de progresso entre dispositivos será necessário adicionar um backend.
