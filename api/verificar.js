const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

export default async function handler(req, res) {
    // Só aceitamos o método GET para verificar o status
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Método não permitido' });
    }

    const { session_id } = req.query;

    if (!session_id) {
        return res.status(400).json({ pago: false, error: 'Session ID ausente' });
    }

    try {
        // Consultamos o Stripe para saber o estado real desta sessão
        const session = await stripe.checkout.sessions.retrieve(session_id);

        if (session.payment_status === 'paid') {
            return res.status(200).json({ 
                pago: true, 
                customer: session.customer_details.email 
            });
        } else {
            return res.status(402).json({ pago: false, status: session.payment_status });
        }
    } catch (err) {
        console.error('Erro Stripe:', err.message);
        return res.status(500).json({ error: 'Erro ao validar pagamento no Stripe' });
    }
}
