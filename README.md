# Classificador e Renomeador de Documentos

Ferramenta que lê um lote de PDFs e fotos, identifica o tipo de documento e o CPF do cliente, e renomeia os arquivos no padrão `{CPF}_{TIPO}.ext`.

## Como funciona

Roda 100% no navegador (Chrome ou Edge) — não tem instalação, não tem servidor, e nenhum arquivo sai da sua máquina. É só um `index.html` com JavaScript.

1. **Escolher pasta** — você aponta a pasta com os documentos.
2. **Processamento** — cada arquivo é lido: PDF com texto embutido é lido direto; PDF escaneado ou foto passa por OCR (reconhecimento de texto).
3. **Revisão** — uma tabela mostra miniatura, CPF e tipo detectados, com indicador de confiança. Você edita o que estiver errado antes de confirmar.
4. **Renomear** — os arquivos selecionados são renomeados na própria pasta, no formato `{CPF}_{TIPO}.ext`.

## Tipos de documento reconhecidos

LAUDO, RG, CPF, CNH, COMPROVANTE_RESIDENCIA, CTPS, CERTIDAO_NASCIMENTO, CERTIDAO_CASAMENTO, PROCURACAO, EXTRATO_INSS, EXAME, RECEITA.

As palavras-chave de cada tipo ficam em [rules.json](rules.json).

## Rodando localmente

A ferramenta usa a File System Access API, que exige HTTPS ou `localhost` — abrir o `index.html` direto (`file://`) não funciona. Suba um servidor simples na pasta:

```bash
python -m http.server 8000
```

E abra `http://localhost:8000`.

## Limitações conhecidas

- OCR baixa um modelo de português (~12MB) na primeira vez que processa um arquivo escaneado.
- Fotos em HEIC (iPhone) não são suportadas pelo navegador — converta para JPG/PNG antes.
- A renomeação altera os arquivos originais na pasta (sem cópia de segurança automática).
