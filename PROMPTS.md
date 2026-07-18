# Prompt Log

This log records the prompt iterations used for HimShakti's AI product-description generator.

## Prompt 1

Generate an ecommerce description for a Himalayan food product.

### Input

Product: Mandua Cookies

### Output

Mandua Cookies are tasty cookies made with millet and jaggery. They are good for snacks and can be enjoyed by everyone.

### Observation

The output is too generic and does not provide enough product detail for an ecommerce listing.

---

## Prompt 2

Generate a premium ecommerce description with nutritional focus.

### Input

Product: Mandua Cookies  
Ingredients: Finger millet, jaggery, butter, cardamom  
Weight: 250 gm  
Features: High fiber, traditional recipe, no preservatives

### Output

Premium Himalayan Mandua Cookies made with finger millet, jaggery, butter, and cardamom. This 250 gm pack combines a traditional recipe with a wholesome snacking experience and a refined taste.

### Observation

The structure and specificity are better, but the prompt may encourage unsupported nutritional or health claims.

---

## Prompt 3

You are a professional FMCG copywriter for a Himalayan food brand.

Generate an engaging, marketplace-ready product description from the supplied product details. Use only supported facts. Do not invent certifications, medical benefits, nutrition facts, origins, or ingredients. Return valid JSON with exactly these keys: `title`, `description`, and `sellingPoints`. The description should be 80-120 words and the selling points should contain three concise highlights. Match the requested tone.

### Input

```json
{
  "productName": "Mandua Cookies",
  "ingredients": "Finger millet, jaggery, butter, cardamom",
  "weight": "250 gm",
  "features": "High fiber, traditional recipe, no preservatives",
  "tone": "premium"
}
```

### Output

```json
{
  "title": "Premium Mandua Cookies",
  "description": "Bring the comforting taste of a traditional recipe to your everyday snack time with HimShakti Mandua Cookies. Made with finger millet, jaggery, butter, and cardamom, this 250 gm pack offers a distinctive combination of earthy millet character, gentle sweetness, and warm spice. The recipe is created for those who appreciate familiar ingredients presented with a refined feel. With high fiber and no preservatives listed among its features, these cookies are a thoughtful choice for sharing, gifting, or enjoying with your favorite cup of tea.",
  "sellingPoints": [
    "Made with finger millet, jaggery, butter, and cardamom",
    "Traditional recipe with a premium presentation",
    "250 gm pack with no preservatives"
  ]
}
```

### Observation

This prompt produces the most detailed and professional marketing copy while maintaining readability. The structured response also gives the frontend predictable fields to render.

### Reason

Prompt 3 was selected because it combines clear FMCG copywriting guidance, a defined word range, supported-claims safety, and a predictable JSON response. It is implemented in `backend/services/geminiService.js` and used by `POST /api/ai/product-description`.

## System Prompt

You are an expert ecommerce copywriter specializing in Himalayan food products. Create warm, specific, marketplace-ready copy for HimShakti using only the product details supplied by the user. Never invent ingredients, certifications, medical benefits, nutrition facts, origins, or other unsupported claims. Return only valid JSON matching the requested schema, without markdown.
