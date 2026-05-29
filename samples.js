/* Sample n8n workflows (standard export shape) */
window.SAMPLE_WORKFLOWS = [
  {
    name: "Enriquecimento de Leads",
    nodes: [
      {
        id: "n1", name: "Webhook", type: "n8n-nodes-base.webhook", typeVersion: 1,
        position: [180, 320],
        parameters: { httpMethod: "POST", path: "novo-lead", responseMode: "onReceived" }
      },
      {
        id: "n2", name: "Normalizar Dados", type: "n8n-nodes-base.set", typeVersion: 3.2,
        position: [440, 320],
        parameters: { mode: "manual", fields: { email: "={{ $json.email.toLowerCase() }}", empresa: "={{ $json.company }}" } }
      },
      {
        id: "n3", name: "Clearbit Enrich", type: "n8n-nodes-base.httpRequest", typeVersion: 4.2,
        position: [700, 320],
        parameters: { method: "GET", url: "https://api.clearbit.com/v2/people/find", authentication: "headerAuth", sendQuery: true }
      },
      {
        id: "n4", name: "Lead Qualificado?", type: "n8n-nodes-base.if", typeVersion: 2,
        position: [960, 320],
        parameters: { conditions: { number: [{ value1: "={{ $json.score }}", operation: "largerEqual", value2: 70 }] } }
      },
      {
        id: "n5", name: "Avisar Vendas", type: "n8n-nodes-base.slack", typeVersion: 2.2,
        position: [1240, 200],
        parameters: { resource: "message", select: "channel", channel: "#vendas", text: "🔥 Novo lead quente!" }
      },
      {
        id: "n6", name: "Arquivar", type: "n8n-nodes-base.noOp", typeVersion: 1,
        position: [1240, 440],
        parameters: {}
      }
    ],
    connections: {
      "Webhook": { main: [[{ node: "Normalizar Dados", type: "main", index: 0 }]] },
      "Normalizar Dados": { main: [[{ node: "Clearbit Enrich", type: "main", index: 0 }]] },
      "Clearbit Enrich": { main: [[{ node: "Lead Qualificado?", type: "main", index: 0 }]] },
      "Lead Qualificado?": {
        main: [
          [{ node: "Avisar Vendas", type: "main", index: 0 }],
          [{ node: "Arquivar", type: "main", index: 0 }]
        ]
      }
    }
  },
  {
    name: "Relatório Diário de Vendas",
    nodes: [
      {
        id: "m1", name: "Toda Manhã 8h", type: "n8n-nodes-base.scheduleTrigger", typeVersion: 1.2,
        position: [180, 300],
        parameters: { rule: { interval: [{ field: "cronExpression", expression: "0 8 * * *" }] } }
      },
      {
        id: "m2", name: "Buscar Pedidos", type: "n8n-nodes-base.postgres", typeVersion: 2.5,
        position: [440, 300],
        parameters: { operation: "executeQuery", query: "SELECT * FROM pedidos WHERE dia = CURRENT_DATE" }
      },
      {
        id: "m3", name: "Calcular Métricas", type: "n8n-nodes-base.code", typeVersion: 2,
        position: [700, 300],
        parameters: { language: "javaScript", jsCode: "const total = items.reduce((s,i)=>s+i.json.valor,0);\nreturn [{ json: { total, qtd: items.length } }];" }
      },
      {
        id: "m4", name: "Montar Planilha", type: "n8n-nodes-base.googleSheets", typeVersion: 4.4,
        position: [960, 200],
        parameters: { operation: "appendOrUpdate", documentId: "1AbC...", sheetName: "Resumo" }
      },
      {
        id: "m5", name: "Enviar Resumo", type: "n8n-nodes-base.emailSend", typeVersion: 2.1,
        position: [960, 420],
        parameters: { fromEmail: "bot@empresa.com", toEmail: "diretoria@empresa.com", subject: "Vendas de hoje" }
      }
    ],
    connections: {
      "Toda Manhã 8h": { main: [[{ node: "Buscar Pedidos", type: "main", index: 0 }]] },
      "Buscar Pedidos": { main: [[{ node: "Calcular Métricas", type: "main", index: 0 }]] },
      "Calcular Métricas": {
        main: [[
          { node: "Montar Planilha", type: "main", index: 0 },
          { node: "Enviar Resumo", type: "main", index: 0 }
        ]]
      }
    }
  }
];
