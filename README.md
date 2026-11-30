# Dev Coffee API

API REST em memória para gerenciar pedidos da cafeteria Dev Coffee. O servidor usa somente módulos nativos do Node.js, sem dependências externas.

## Requisitos

- Node.js 18 ou superior

## Como executar

```bash
npm start
```

O servidor fica disponível em `http://localhost:3000`. Para escolher outra porta, defina a variável de ambiente `PORT` antes de iniciar.

## Modelo do pedido

```json
{
  "id": 1,
  "client": "Ana Silva",
  "item": "Cappuccino",
  "status": "pendente"
}
```

Os status aceitos são `pendente`, `pronto` e `cancelado`. Os dados são guardados apenas na memória e reiniciam junto com o servidor.

## Rotas

### Criar pedido — `POST /orders`

```bash
curl -X POST http://localhost:3000/orders \\
  -H "Content-Type: application/json" \\
  -d '{"client":"Ana Silva","item":"Cappuccino"}'
```

Retorna `201 Created`, gera um ID sequencial e define o status inicial como `pendente`. Corpo inválido ou campos ausentes retornam `400 Bad Request`.

### Listar pedidos — `GET /orders`

```bash
curl http://localhost:3000/orders
```

Para filtrar por status:

```bash
curl "http://localhost:3000/orders?status=pendente"
```

Retorna `200 OK` com uma lista JSON.

### Buscar pedido — `GET /orders/:id`

```bash
curl http://localhost:3000/orders/1
```

Retorna `200 OK` com o pedido ou `404 Not Found` se ele não existir.

### Atualizar status — `PATCH /orders/:id/status`

```bash
curl -X PATCH http://localhost:3000/orders/1/status \\
  -H "Content-Type: application/json" \\
  -d '{"status":"pronto"}'
```

Retorna `200 OK` com o pedido atualizado. Status inválido ou corpo JSON inválido retornam `400 Bad Request`; pedido inexistente retorna `404 Not Found`.

### Remover pedido — `DELETE /orders/:id`

```bash
curl -i -X DELETE http://localhost:3000/orders/1
```

Retorna `204 No Content` sem corpo quando remove o pedido ou `404 Not Found` se ele não existir.

### Rota ou método não previsto

Qualquer outra rota ou método retorna `404 Not Found` com uma mensagem JSON descritiva.

## Autor

Gabriel Alves da Silva  
Universidade Luterana do Brasil (ULBRA) — curso de Análise e Desenvolvimento de Sistemas.
