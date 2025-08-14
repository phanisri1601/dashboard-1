# IM Solutions Chatbot

A modern, intelligent chatbot for IM Solutions digital marketing agency built with Flask, LangChain, and Gemini AI. The chatbot provides instant customer support by answering questions about services, contact information, careers, and company information.

## 🚀 Features

- **Intelligent RAG System**: Uses Retrieval-Augmented Generation with scraped website data
- **Modern UI**: Beautiful, responsive design with smooth animations
- **Real-time Chat**: Instant messaging with typing indicators
- **Quick Actions**: Pre-defined buttons for common queries
- **Mobile Responsive**: Works perfectly on all devices
- **Connection Status**: Real-time connection monitoring
- **Error Handling**: Robust error handling and user feedback

## 🛠️ Technology Stack

- **Backend**: Flask (Python)
- **AI/ML**: LangChain, Google Gemini AI
- **Vector Database**: ChromaDB
- **Embeddings**: HuggingFace Sentence Transformers
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Styling**: Custom CSS with modern design patterns
- **Icons**: Font Awesome

## 📋 Prerequisites

- Python 3.8 or higher
- pip (Python package installer)
- Internet connection (for API calls and model downloads)

## 🚀 Installation

1. **Clone or download the project files**

2. **Install Python dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Run the application**:
   ```bash
   python app.py
   ```

4. **Open your browser** and navigate to:
   ```
   http://localhost:5000
   ```

## 📁 Project Structure

```
dashboard/
├── app.py                 # Main Flask application
├── requirements.txt       # Python dependencies
├── README.md             # This file
├── templates/
│   └── index.html        # Main HTML template
└── static/
    ├── css/
    │   └── style.css     # Stylesheet
    └── js/
        └── script.js     # JavaScript functionality
```

## 🔧 Configuration

The application uses your provided Gemini API key. The key is already configured in the code:

```python
gemini_api_key = "AIzaSyBBa8F9bMWzQMdUDQSspYj6x4peUsPn3pA"
```

## 🌐 Data Sources

The chatbot scrapes information from the following IM Solutions pages:
- Homepage
- About Us
- Our Clients
- Careers/Jobs
- Blog
- Contact Us

## 💬 Usage

1. **Start a conversation**: Type your message in the input field
2. **Use quick actions**: Click on pre-defined buttons for common questions
3. **Ask about services**: "What services do you offer?"
4. **Get contact info**: "How can I contact you?"
5. **Learn about the company**: "Tell me about IM Solutions"
6. **Career inquiries**: "Do you have job openings?"

## 🎨 UI Features

- **Gradient Background**: Beautiful purple gradient theme
- **Message Bubbles**: Distinct styling for user and bot messages
- **Typing Indicators**: Shows when the bot is processing
- **Status Indicators**: Real-time connection status
- **Smooth Animations**: Fade-in effects and hover animations
- **Responsive Design**: Adapts to all screen sizes

## 🔍 API Endpoints

- `GET /` - Main chatbot interface
- `POST /chat` - Send messages and get responses
- `GET /health` - Health check and status

## 🛡️ Security Features

- **XSS Protection**: HTML escaping for user inputs
- **Input Validation**: Message length limits and validation
- **Error Handling**: Graceful error handling and user feedback

## 🚀 Deployment

To deploy this application:

1. **For local development**: Simply run `python app.py`
2. **For production**: Consider using Gunicorn or uWSGI
3. **For cloud deployment**: Can be deployed on Heroku, AWS, or any cloud platform

## 🔧 Troubleshooting

### Common Issues:

1. **Import Errors**: Make sure all dependencies are installed
   ```bash
   pip install -r requirements.txt
   ```

2. **API Key Issues**: Verify your Gemini API key is valid

3. **Port Already in Use**: Change the port in `app.py`
   ```python
   app.run(debug=True, host='0.0.0.0', port=5001)  # Change port number
   ```

4. **Model Download Issues**: The first run may take time to download models

## 📱 Mobile Support

The chatbot is fully responsive and works great on:
- Smartphones
- Tablets
- Desktop computers
- All modern browsers

## 🎯 Quick Start Commands

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py

# Open in browser
open http://localhost:5000
```

## 📞 Support

If you encounter any issues:
1. Check the console for error messages
2. Verify your internet connection
3. Ensure all dependencies are installed
4. Check that the Gemini API key is valid

## 🔄 Updates

The chatbot automatically:
- Scrapes the latest website content on startup
- Updates the knowledge base with current information
- Maintains conversation context
- Provides real-time responses

## 📄 License

This project is created for IM Solutions. Please ensure you have the necessary permissions to use the Gemini API key and website content.

---

**Enjoy chatting with your IM Solutions Assistant! 🤖✨** 