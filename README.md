# Dankly 🪄

Dankly is a modern, AI-powered meme generator built with React and Vite. It allows you to create hilarious memes instantly by uploading your own images or using built-in templates, and features an AI "Magic Captions" tool that analyzes your images to generate context-aware, funny captions using the Gemini API.

## ✨ Features

*   **AI Magic Captions:** Upload an image and let the Gemini AI analyze it to automatically generate hilarious, context-aware meme captions.
*   **Advanced Text Editing:** Add multiple text elements, drag them around the canvas, and customize their font, size, and color.
*   **Multi-Image Support:** Add a second image to your canvas to create reaction memes or multi-panel layouts.
*   **Image Cropping:** Built-in image cropping tool to get the perfect framing for your meme templates.
*   **Undo/Redo History:** Made a mistake? Easily undo or redo your text and image adjustments.
*   **Export:** Download your finished meme as a high-quality PNG using `html2canvas`.
*   **Responsive Design:** A beautiful, dark-themed UI built with Tailwind CSS that works great on desktop and mobile.

## 🚀 Tech Stack

*   **Frontend Framework:** [React 19](https://react.dev/)
*   **Build Tool:** [Vite](https://vitejs.dev/)
*   **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
*   **AI Integration:** [@google/genai](https://www.npmjs.com/package/@google/genai) (Gemini API)
*   **Icons:** [Lucide React](https://lucide.dev/)
*   **Image Processing:** `react-image-crop` & `html2canvas`

## 🛠️ Getting Started

### Prerequisites

*   Node.js (v18 or higher recommended)
*   A Google Gemini API Key

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/ryf-me/Dankly-AI-Meme-Generator.git
    cd dankly
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

3.  Set up your environment variables:
    *   Rename `.env.example` to `.env`
    *   Add your Gemini API key to the `.env` file:
        ```env
        GEMINI_API_KEY=your_api_key_here
        ```

4.  Start the development server:
    ```bash
    npm run dev
    ```

5.  Open your browser and navigate to `http://localhost:3000`.

## 💡 How to Use

1.  **Upload an Image:** Click the "Upload Image" button or select one of the starter templates.
2.  **Generate AI Captions:** Click the "Magic Captions" button. The AI will analyze your image and provide a list of funny captions. Click any caption to add it to your meme.
3.  **Customize:** 
    *   Drag the text around to position it.
    *   Use the controls on the left to change the font, color, and size.
    *   Use the "Add Text" button to add your own custom text.
    *   Adjust the image scale or crop it using the Image Adjustments panel.
4.  **Download:** Once you're happy with your creation, click the "Download" button in the top right corner to save your meme!

## 🚀 Deploying to Vercel

This project is fully configured for deployment on Vercel. It uses Vercel Serverless Functions (`/api`) to securely handle the Gemini API calls without exposing your API key to the public.

1. Push your code to a GitHub repository.
2. Go to [Vercel](https://vercel.com) and click **Add New Project**.
3. Import your GitHub repository.
4. In the **Environment Variables** section, add your Gemini API key:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** `your_actual_api_key_here`
5. Click **Deploy**. Vercel will automatically detect Vite and build your project.

## 🔒 Security Note

The application is architected to be 100% secure. The frontend code **never** imports or has access to your `GEMINI_API_KEY`. 
- **Local Development:** Uses a local Express server (`server.ts`) to securely proxy API requests to Gemini.
- **Production (Vercel):** Automatically uses Vercel Serverless Functions (`/api/generate-captions.ts`) to handle the API calls securely on the backend.

This guarantees your API key cannot be leaked in the client-side JavaScript bundle.

## 🧑‍💻 About Us

**Developer:** Insath Raif  
**Role:** Software Engineering Student  
**Email:** [insathraif004@gmail.com](mailto:insathraif004@gmail.com)

If you have any feedback, suggestions, or bug reports, please send them to the email above!

## 📄 License

This project is open-source and available under the MIT License.
