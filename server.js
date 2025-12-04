import express from 'express';
import Stripe from 'stripe';
import cors from 'cors';

const app = express();
app.use(express.json());

// Configuración de CORS: permite solo tu dominio Softr
app.use(cors({
  origin: 'http://localhost:3000', // cámbialo por tu dominio Softr cuando lo subas
  methods: ['POST'],
  allowedHeaders: ['Content-Type']
}));

// Clave secreta de Stripe (modo prueba)
const stripe = new Stripe('process.env.STRIPE_SECRET_KEY');

// Función para convertir monto a centavos
const parseAmountToCents = (amountStr) => {
  const n = Number(amountStr);
  if (!Number.isFinite(n) || n <= 0) throw new Error('Monto inválido');
  return Math.round(n * 100);
};

// Endpoint para crear Payment Link
app.post('/create-payment-link', async (req, res) => {
  try {
    const { serviceName, amountMXN, description } = req.body;

    if (!serviceName || !amountMXN) {
      return res.status(400).json({ error: 'Faltan campos: serviceName y amountMXN' });
    }

    const unit_amount = parseAmountToCents(amountMXN);

    // Crear Price ad-hoc
    const price = await stripe.prices.create({
      currency: 'mxn',
      unit_amount,
      product_data: {
        name: serviceName,
        description: description || undefined
      }
    });

    // Crear Payment Link
    const link = await stripe.paymentLinks.create({
      line_items: [{ price: price.id, quantity: 1 }],
      allow_promotion_codes: false
    });

    return res.json({
      url: link.url,
      priceId: price.id,
      linkId: link.id
    });
  } catch (error) {
    console.error('Stripe error:', error);
    return res.status(400).json({ error: error.message });
  }
});

const port = 3000;
app.listen(port, () => {
  console.log(`API lista en puerto ${port}`);
});
