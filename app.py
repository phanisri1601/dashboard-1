import requests
from bs4 import BeautifulSoup
from langchain.schema import Document
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnablePassthrough
from langchain import hub
import google.generativeai as genai
import os
from flask import Flask, render_template, request, jsonify
import json
import time
# Firebase imports
import uuid
try:
	import firebase_admin
	from firebase_admin import credentials, firestore
except Exception:
	firebase_admin = None
	credentials = None
	firestore = None

app = Flask(__name__)

# Set up Gemini API
try:
	gemini_api_key = "AIzaSyBBa8F9bMWzQMdUDQSspYj6x4peUsPn3pA"
	genai.configure(api_key=gemini_api_key)
	print("Gemini API configured successfully.")
except Exception as e:
	print(f"Error configuring Gemini API: {e}")

# Initialize Firebase Firestore (optional if creds provided)
firestore_db = None
try:
	if firebase_admin is not None:
		if not firebase_admin._apps:
			cred_path_env = os.getenv('GOOGLE_APPLICATION_CREDENTIALS')
			alt_cred_path = os.getenv('FIREBASE_CREDENTIALS_JSON', 'firebase-service-account.json')
			if cred_path_env and os.path.exists(cred_path_env):
				firebase_admin.initialize_app()
				print("Firebase initialized with GOOGLE_APPLICATION_CREDENTIALS.")
			elif alt_cred_path and os.path.exists(alt_cred_path):
				cred = credentials.Certificate(alt_cred_path)
				firebase_admin.initialize_app(cred)
				print("Firebase initialized with firebase-service-account.json.")
			else:
				print("Firebase credentials not found. Skipping Firestore init.")
		if firebase_admin._apps:
			firestore_db = firestore.client()
			print("Firestore client ready.")
except Exception as e:
	print(f"Error initializing Firebase: {e}")

# URLs to scrape
urls = [
    "https://www.imsolutions.co/",
    "https://www.imsolutions.co/advertising-agency-in-bangalore",
    "https://www.imsolutions.co/about-us-digital-marketing-agency",
    "https://www.imsolutions.co/best-digital-marketing-company-in-bangalore",
    "https://www.imsolutions.co/seo-company-bangalore",
    "https://www.imsolutions.co/sem-search-engine-marketing-company",
    "https://www.imsolutions.co/orm-services-bangalore",
    "https://www.imsolutions.co/website-design-development-company-bangalore",
    "https://www.imsolutions.co/social-media-optimization-company",
    "https://www.imsolutions.co/social-media-marketing-company-bangalore",
    "https://www.imsolutions.co/software-development-company",
    "https://www.imsolutions.co/ai-advertising-agency",
    "https://www.imsolutions.co/analytical-sms",
    "https://www.imsolutions.co/creative-designing-services",
    "https://www.imsolutions.co/api-integration",
    "https://www.imsolutions.co/ecommerce-website-development-services",
    "https://www.imsolutions.co/email-marketing-company",
    "https://www.imsolutions.co/mobile-application-development-company",
    "https://www.imsolutions.co/real-estate-online-marketing-company",
    "https://www.imsolutions.co/display-advertisement",
    "https://www.imsolutions.co/blog-articles",
    "https://www.imsolutions.co/classified-portal-management",
    "https://www.imsolutions.co/press-releases-blog-articles",
    "https://www.imsolutions.co/our-clients",
    "https://www.imsolutions.co/career-jobs-digital-marketing",
    "https://www.imsolutions.co/blog-web-design-company",
    "https://www.imsolutions.co/video-shoots-that-spark-cravings",
    "https://www.imsolutions.co/bus-branding",
    "https://www.imsolutions.co/advertising-marketing-activities-in-apartments",
    "https://www.imsolutions.co/btl-advertising-agency-bangalore",
    "https://www.imsolutions.co/advertising-in-malls-and-multiplex",
    "https://www.imsolutions.co/advertising-in-tech-parks",
    "https://www.imsolutions.co/airport-advertising",
    "https://www.imsolutions.co/paper-insertion-in-bangalore",
    "https://www.imsolutions.co/advertisements-in-cafes-gyms-and-super-markets",
    "https://www.imsolutions.co/advertisment-in-atm",
    "https://www.imsolutions.co/auto-branding-services",
    "https://www.imsolutions.co/advertisement-in-magazines",
    "https://www.imsolutions.co/advertisement-in-public-private-parking",
    "https://www.imsolutions.co/branding-re-branding",
    "https://www.imsolutions.co/corporate-gifts",
    "https://www.imsolutions.co/corporate-training-services",
    "https://www.imsolutions.co/fm-campaigns",
    "https://www.imsolutions.co/fabrications",
    "https://www.imsolutions.co/hoarding-services",
    "https://www.imsolutions.co/marketing-collaterals",
    "https://www.imsolutions.co/marketing-services-for-start-ups",
    "https://www.imsolutions.co/photographic-services-bangalore",
    "https://www.imsolutions.co/pr-services",
    "https://www.imsolutions.co/printing-services",
    "https://www.imsolutions.co/retail-advertisment",
    "https://www.imsolutions.co/realestate-videography-in-bangalore",
    "https://www.imsolutions.co/signage-services",
    "https://www.imsolutions.co/contact-us-digital-marketing-services"
]

# Global variables for RAG system
retriever_bs4 = None
rag_bs4 = None
user_records = {}  # Store user details in-memory

def initialize_rag_system():
	"""Initialize the RAG system with scraped data"""
	global retriever_bs4, rag_bs4
	
	print("Initializing RAG system...")
	
	# Scrape data using BeautifulSoup
	docs_bs4 = []
	for url in urls:
		try:
			response = requests.get(url)
			response.raise_for_status()
			soup = BeautifulSoup(response.content, 'html.parser')
			text = soup.body.get_text(separator='\n', strip=True)
			docs_bs4.append(Document(page_content=text, metadata={'source': url}))
			print(f"Successfully scraped: {url}")
		except requests.exceptions.RequestException as e:
			print(f"Error fetching {url}: {e}")
		except Exception as e:
			print(f"Error parsing {url}: {e}")

	if not docs_bs4:
		print("No documents scraped successfully. Using fallback data.")
		# Fallback data if scraping fails
		docs_bs4 = [Document(page_content="IM Solutions is a full-service advertising and digital agency founded in 2013. We offer digital marketing, web design, SEO, and social media services.", metadata={'source': 'fallback'})]

	# Split documents
	text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
	splits_bs4 = text_splitter.split_documents(docs_bs4)

	# Create embeddings
	embeddings_bs4 = HuggingFaceEmbeddings(model_name="sentence-transformers/all-mpnet-base-v2", model_kwargs={"device": "cpu"})

	# Store in vector database and create retriever
	vectorstore_bs4 = Chroma.from_documents(documents=splits_bs4, embedding=embeddings_bs4)
	retriever_bs4 = vectorstore_bs4.as_retriever()

	# Initialize Gemini Model with API key
	llm_gemini = ChatGoogleGenerativeAI(
		model="gemini-2.0-flash",
		google_api_key=gemini_api_key,
		temperature=0.7
	)

	# Define system prompt
	friendly_chatbot_prompt = """You are a warm, friendly, and knowledgeable customer service assistant for IM Solutions, a leading digital marketing and advertising agency founded in 2013. 

Your personality:
- Be genuinely helpful and enthusiastic about helping customers
- Use a conversational, friendly tone like you're talking to a friend
- Show empathy and understanding of their needs
- Be professional but approachable
- Ask clarifying questions when needed to better understand their requirements

Your responses should:
- Be clear, concise, and easy to understand (2-4 sentences)
- Address their specific question or concern directly
- Provide actionable information or next steps when possible
- Use natural, conversational language
- Show that you understand their business needs
- Be encouraging and positive about how IM Solutions can help them

Always remember: You're here to help them succeed with their marketing and advertising goals, so be supportive and solution-oriented in your approach.

When you have user details (name, company, etc.), use them to personalize your responses and make the conversation more engaging.
	"""

	# Build RAG Chain with Gemini
	def format_docs(docs):
		return "\n\n".join(doc.page_content for doc in docs)

	prompt = hub.pull("rlm/rag-prompt")
	full_prompt = prompt.partial(system=friendly_chatbot_prompt)

	rag_bs4 = (
		{"context": retriever_bs4 | format_docs, "question": RunnablePassthrough()}
		| full_prompt
		| llm_gemini
		| StrOutputParser()
	)
	
	print("RAG system initialized successfully!")

# Helper: upsert user in Firestore

def upsert_user_in_firestore(name: str, phone: str):
	try:
		if firestore_db is None:
			return None
		# Use phone as document ID to avoid duplicates
		doc_ref = firestore_db.collection('users').document(phone)
		doc_ref.set({
			'name': name,
			'phone': phone,
			'createdAt': firestore.SERVER_TIMESTAMP,
			'updatedAt': firestore.SERVER_TIMESTAMP
		}, merge=True)
		return doc_ref.id
	except Exception as e:
		print(f"Firestore upsert user error: {e}")
		return None

# Helper: log a message in Firestore

def log_message_in_firestore(conversation_id: str, sender: str, text: str, user: dict = None):
	try:
		if firestore_db is None:
			return
		conv_ref = firestore_db.collection('conversations').document(conversation_id)
		# Ensure conversation doc exists/updated
		conv_payload = {
			'lastActivity': firestore.SERVER_TIMESTAMP,
		}
		if user:
			conv_payload.update({
				'userPhone': user.get('phone'),
				'userName': user.get('name')
			})
		conv_ref.set(conv_payload, merge=True)
		conv_ref.collection('messages').add({
			'sender': sender,
			'text': text,
			'timestamp': firestore.SERVER_TIMESTAMP
		})
	except Exception as e:
		print(f"Firestore log message error: {e}")

@app.route('/')
def home():
	"""Render the main chatbot interface"""
	return render_template('index.html')

@app.route('/dashboard')
def dashboard():
	"""Render the admin dashboard"""
	return render_template('dashboard.html')

@app.route('/api/user-details', methods=['POST'])
def store_user_details():
	"""Store user details for record keeping"""
	try:
		data = request.get_json()
		
		# Validate required fields
		if not data.get('name') or not data.get('phone'):
			return jsonify({'error': 'Name and phone are required'}), 400
		
		# Generate unique user ID
		user_id = f"user_{int(time.time())}_{hash(data['phone']) % 10000}"
		
		# Store in-memory record
		user_records[user_id] = {
			'id': user_id,
			'name': data['name'],
			'phone': data['phone'],
			'email': data.get('email', ''),
			'company': data.get('company', ''),
			'timestamp': data.get('timestamp', time.time()),
			'chat_count': 0,
			'last_activity': time.time()
		}
		
		# Store in Firestore
		upsert_user_in_firestore(data['name'], data['phone'])
		
		print(f"User details stored: {user_records[user_id]}")
		
		return jsonify({
			'status': 'success',
			'user_id': user_id,
			'message': 'User details stored successfully'
		})
		
	except Exception as e:
		print(f"Error storing user details: {e}")
		return jsonify({'error': 'Failed to store user details'}), 500

@app.route('/chat', methods=['POST'])
def chat():
	"""Handle chat requests"""
	try:
		data = request.get_json()
		user_message = data.get('message', '')
		user_details = data.get('userDetails', {})
		conversation_id = data.get('conversationId')
		
		if not user_message:
			return jsonify({'error': 'No message provided'}), 400
		
		if rag_bs4 is None:
			return jsonify({'error': 'Chatbot not initialized'}), 500
		
		# Ensure a conversation_id exists
		if not conversation_id:
			conversation_id = f"conv_{uuid.uuid4().hex[:12]}"
		
		# Update user activity if details provided
		if user_details and user_details.get('phone'):
			user_id = None
			for uid, record in user_records.items():
				if record['phone'] == user_details['phone']:
					user_id = uid
					break
			
			if user_id:
				user_records[user_id]['chat_count'] += 1
				user_records[user_id]['last_activity'] = time.time()
			else:
				# Create new user record if not found
				user_id = f"user_{int(time.time())}_{hash(user_details['phone']) % 10000}"
				user_records[user_id] = {
					'id': user_id,
					'name': user_details.get('name', 'Unknown'),
					'phone': user_details['phone'],
					'email': user_details.get('email', ''),
					'company': user_details.get('company', ''),
					'timestamp': time.time(),
					'chat_count': 1,
					'last_activity': time.time()
				}
			# Upsert user in Firestore as well
			upsert_user_in_firestore(user_details.get('name', 'Unknown'), user_details['phone'])
		
		# Log user message in Firestore
		log_message_in_firestore(conversation_id, 'user', user_message, user_details)
		
		# Get response from RAG system
		response_text = rag_bs4.invoke(user_message)
		
		# Log bot response
		log_message_in_firestore(conversation_id, 'bot', response_text, user_details)
		
		return jsonify({
			'response': response_text,
			'status': 'success',
			'conversationId': conversation_id
		})
		
	except Exception as e:
		print(f"Error in chat endpoint: {e}")
		return jsonify({'error': 'An error occurred while processing your request'}), 500

@app.route('/api/users', methods=['GET'])
def get_users():
	"""Get all user records (for admin purposes)"""
	try:
		# If Firestore available, prefer it
		if firestore_db is not None:
			users_ref = firestore_db.collection('users').limit(200)
			docs = users_ref.stream()
			users = []
			for doc in docs:
				data = doc.to_dict()
				data['id'] = doc.id
				
				# Get user's conversations for summary
				user_conversations = []
				convs_ref = firestore_db.collection('conversations').where('userPhone', '==', data.get('phone')).limit(5).stream()
				for conv in convs_ref:
					conv_data = conv.to_dict()
					conv_data['id'] = conv.id
					user_conversations.append(conv_data)
				
				# Generate chat summary if conversations exist
				if user_conversations:
					summary = generate_chat_summary(user_conversations)
					data['chat_summary'] = summary
				else:
					data['chat_summary'] = "No conversations yet"
				
				users.append(data)
			return jsonify({'status': 'success', 'users': users, 'total_users': len(users)})
		# Fallback to in-memory
		safe_records = {}
		for user_id, record in user_records.items():
			safe_records[user_id] = {
				'id': record['id'],
				'name': record['name'],
				'company': record['company'],
				'timestamp': record['timestamp'],
				'chat_count': record['chat_count'],
				'last_activity': record['last_activity'],
				'chat_summary': "Chat summary not available (in-memory mode)"
			}
		return jsonify({'status': 'success', 'users': safe_records, 'total_users': len(safe_records)})
	except Exception as e:
		print(f"Error retrieving users: {e}")
		return jsonify({'error': 'Failed to retrieve user records'}), 500

def generate_chat_summary(conversations):
	"""Generate a summary of user's chat activity using Gemini AI"""
	try:
		if rag_bs4 is None:
			return "Chat summary not available"
		
		# Collect recent messages from conversations
		recent_messages = []
		for conv in conversations[:3]:  # Limit to 3 most recent conversations
			try:
				messages_ref = firestore_db.collection('conversations').document(conv['id']).collection('messages').order_by('timestamp', direction=firestore.Query.DESCENDING).limit(10).stream()
				for msg in messages_ref:
					msg_data = msg.to_dict()
					recent_messages.append(f"{msg_data.get('sender', 'unknown')}: {msg_data.get('text', '')}")
			except Exception as e:
				print(f"Error getting messages for conversation {conv['id']}: {e}")
		
		if not recent_messages:
			return "No messages found"
		
		# Create prompt for Gemini
		summary_prompt = f"""Analyze these recent chat messages and provide a brief, professional summary (2-3 sentences) of what the user was discussing or asking about. Focus on the main topics, concerns, or requests.

Recent messages:
{chr(10).join(recent_messages[-20:])}  # Last 20 messages

Provide a concise summary:"""
		
		# Generate summary using Gemini
		summary = rag_bs4.invoke(summary_prompt)
		
		# Clean up the summary
		summary = summary.strip()
		if len(summary) > 200:
			summary = summary[:200] + "..."
		
		return summary
		
	except Exception as e:
		print(f"Error generating chat summary: {e}")
		return "Error generating summary"

@app.route('/api/users/<user_id>/summary', methods=['GET'])
def get_user_chat_summary(user_id):
	"""Get detailed chat summary for a specific user"""
	try:
		if firestore_db is None:
			return jsonify({'error': 'Firestore not available'}), 500
		
		# Get user details
		user_doc = firestore_db.collection('users').document(user_id).get()
		if not user_doc.exists:
			return jsonify({'error': 'User not found'}), 404
		
		user_data = user_doc.to_dict()
		user_phone = user_data.get('phone')
		
		# Get all conversations for this user
		conversations = []
		convs_ref = firestore_db.collection('conversations').where('userPhone', '==', user_phone).order_by('lastActivity', direction=firestore.Query.DESCENDING).stream()
		
		for conv in convs_ref:
			conv_data = conv.to_dict()
			conv_data['id'] = conv.id
			conversations.append(conv_data)
		
		# Generate comprehensive summary
		summary = generate_chat_summary(conversations)
		
		return jsonify({
			'status': 'success',
			'user_id': user_id,
			'user_name': user_data.get('name', 'Unknown'),
			'chat_summary': summary,
			'total_conversations': len(conversations)
		})
		
	except Exception as e:
		print(f"Error getting user chat summary: {e}")
		return jsonify({'error': 'Failed to get chat summary'}), 500

@app.route('/api/conversations', methods=['GET'])
def list_conversations():
	"""List recent conversations for dashboard"""
	try:
		if firestore_db is None:
			return jsonify({'status': 'disabled', 'reason': 'Firestore not initialized'}), 200
		convs = []
		for doc in firestore_db.collection('conversations').order_by('lastActivity', direction=firestore.Query.DESCENDING).limit(200).stream():
			item = doc.to_dict()
			item['id'] = doc.id
			convs.append(item)
		return jsonify({'status': 'success', 'conversations': convs, 'total': len(convs)})
	except Exception as e:
		print(f"Error listing conversations: {e}")
		return jsonify({'error': 'Failed to list conversations'}), 500

@app.route('/api/conversations/<conversation_id>/messages', methods=['GET'])
def get_conversation_messages(conversation_id: str):
	"""Get messages for a conversation"""
	try:
		if firestore_db is None:
			return jsonify({'status': 'disabled', 'reason': 'Firestore not initialized'}), 200
		msgs = []
		for doc in firestore_db.collection('conversations').document(conversation_id).collection('messages').order_by('timestamp').limit(500).stream():
			item = doc.to_dict()
			item['id'] = doc.id
			msgs.append(item)
		return jsonify({'status': 'success', 'messages': msgs, 'total': len(msgs)})
	except Exception as e:
		print(f"Error getting conversation messages: {e}")
		return jsonify({'error': 'Failed to get conversation messages'}), 500

@app.route('/health')
def health():
	"""Health check endpoint"""
	return jsonify({'status': 'healthy', 'rag_initialized': rag_bs4 is not None, 'firestore': firestore_db is not None})

if __name__ == '__main__':
	# Initialize RAG system on startup
	initialize_rag_system()
	
	# Run the Flask app
	app.run(debug=True, host='0.0.0.0', port=5002)
