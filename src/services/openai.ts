import OpenAI from 'openai';

// Initialize OpenAI client with proper type checking
const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true
});

// Define a type for the expected response structure
interface CuttingListResponse {
  html: string;
  error?: string;
}

export async function analyzeCuttingListImage(imageUrl: string): Promise<any> {
  // Validate the API key
  if (!import.meta.env.VITE_OPENAI_API_KEY) {
    throw new Error('OpenAI API key is not configured');
  }

  // Validate the image URL
  if (!imageUrl || !isValidUrl(imageUrl)) {
    throw new Error('Invalid image URL provided');
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Updated to correct model name
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze the interior design diagram and generate precise plywood cutting lists for each box (Box #1 to #5) in HTML tables. Follow these exact specifications:
1. **Dimension Formulas:**
   - * mention the w all width values h height values and d depth values
   - *Top/Bottom Width* = (Box width - 32mm)
   - *Vertical Height* = Base depth - 20mm (for center) / - 0mm (for sides)
   - *Shelf Width* = (Box width - 40mm)
   - *Backer Sheet* = (Box width + 8mm) × (Total height + 8mm)

2. **Material Specifications:**
   - Plywood thickness: 16mm for all structural pieces
   - Backer sheet thickness: 6mm
   - All dimensions in millimeters

3. **Box-Specific Requirements smaple:**
html
<!-- Boxes #1 -->
<table>
  <tr><th>S NO</th><th>PART NAME</th><th>WIDTH</th><th>HEIGHT</th><th>QTY</th><th>THICKNESS</th></tr>
  <tr><td>1</td><td>Top/Bottom</td><td>[BoxWidth-32]</td><td>300</td><td>2</td><td>16</td></tr>
  <tr><td>2</td><td>Left/Right Verticals</td><td>[Height]</td><td>300</td><td>2</td><td>16</td></tr>
  <tr><td>3</td><td>Center Vertical</td><td>[Height-20]</td><td>300</td><td>1</td><td>16</td></tr>
  <tr><td>4</td><td>Shelf</td><td>[BoxWidth-40]</td><td>260</td><td>1</td><td>16</td></tr>
  <tr><td>5</td><td>Backer Sheet</td><td>[BoxWidth+8]</td><td>662</td><td>1</td><td>6</td></tr>
</table>

Output Requirements:

Separate HTML table for each box

Include box number in header
`
            },
            {
              type: "image_url",
              image_url: {
                url: imageUrl,
                detail: "high"
              }
            }
          ]
        }
      ],
      max_tokens: 4096
    });
    if (!response.choices[0].message.content) {
      throw new Error('No response content received from OpenAI');
    }
    return response;
  } catch (error) {
    console.error('Error analyzing image:', error);
    return error instanceof Error ? error.message : 'Unknown error occurred';
    // return { 
    //   html: '<div class="error">Failed to analyze image. Please try again.</div>',
    //   error: error instanceof Error ? error.message : 'Unknown error occurred'
    // };
  }
}

// Helper function to validate URLs
function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}