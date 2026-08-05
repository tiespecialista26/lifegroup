# Gestão Life Group - Discípulos de Jesus

Sistema web de gestão para o Life Group com:

- autenticação administrativa inicial
- troca obrigatória de senha no primeiro login
- banco local em `localStorage` (pronto para ser conectado a Cloudflare D1)
- módulos de membros, frequência, roteiro/escala, aniversariantes e visitantes

## Credenciais iniciais

- Matheus Amorim Pereira — matheussamorimpereira@gmail.com — senha inicial `admin123`
- Sarah Amorim Pereira — sarahamorimpereira@gmail.com — senha inicial `admin123`

## Login de equipe

Ao atribuir a função `Dirigente`, `Auxiliar` ou `Líder` em um membro, o sistema cria automaticamente um acesso com:

- e-mail do membro, ou `telefone@paz.church`
- senha padrão `paz12345`

## Execução local

Abra a pasta em um navegador ou rode um servidor estático simples:

```bash
python -m http.server 8000
```

Depois acesse:

http://localhost:8000
