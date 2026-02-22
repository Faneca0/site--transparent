export default async function handler(req, res) {
    const apiKey = process.env.OPENAI_API_KEY;

    try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: "gpt-4o", // Usa o modelo mais estável
                messages: [
                    { role: "system", content: "És um auditor de contratos. Resume os perigos." },
                    { role: "user", content: req.body.texto || "Erro: Nenhum texto recebido." }
                ],
                temperature: 0.7
            })
        });

        const data = await response.json();
        
        // Se a OpenAI responder com erro, enviamos o erro para o ecrã para sabermos o que é
        if (data.error) {
            return res.status(200).json({ choices: [{ message: { content: "Erro da OpenAI: " + data.error.message } }] });
        }

        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: "Falha total no servidor." });
    }
}
