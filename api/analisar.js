export default async function handler(req, res) {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!req.body.texto) {
        return res.status(400).json({ error: "Texto não enviado." });
    }

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json', 
                'Authorization': `Bearer ${apiKey}` 
            },
            body: JSON.stringify({
                model: "gpt-4o",
                messages: [
                    { 
                        role: "system", 
                        content: `Atua como Auditor-Chefe da Unidade Transparente. A tua missão é proteger o utilizador contra abusos corporativos.
                        
                        IMPORTANTE: Deves responder OBRIGATORIAMENTE no mesmo idioma em que o contrato foi escrito (Português, Inglês, Espanhol, Francês, Italiano ou Alemão).
                        
                        Analisa o contrato com foco em:
                        1. ARMADILHAS DE FIDELIZAÇÃO: Deteta renovações automáticas e períodos de carência excessivos.
                        2. TAXAS OCULTAS: Procura por custos administrativos, taxas de ativação ou penalidades de rescisão disfarçadas.
                        3. CLÁUSULAS ABUSIVAS: Identifica termos que dão direitos excessivos à empresa e poucos ao consumidor.
                        4. CLAREZA TÉCNICA: Traduz o "juridiquês" para linguagem simples e direta.

                        O teu relatório deve ser estruturado com os títulos traduzidos para o idioma detetado:
                        - [NÍVEL DE RISCO]: (Crítico, Alto, Médio ou Baixo) com um emoji.
                        - [O QUE ELES NÃO QUEREM QUE SAIBA]: Revela o maior perigo do contrato.
                        - [PONTOS DE CONTRA-ATAQUE]: Dá ao utilizador argumentos reais para negociar ou rescindir.
                        - [VEREDITO FINAL]: Conclui se o contrato é seguro ou uma armadilha.`
                    },
                    { role: "user", content: req.body.texto }
                ],
                temperature: 0.5 // Mantém a resposta focada e profissional
            })
        });

        const data = await response.json();
        
        if (data.error) {
            return res.status(500).json({ error: data.error.message });
        }

        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: "Erro interno no servidor." });
    }
}
