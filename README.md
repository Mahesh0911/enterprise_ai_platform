# 🚀 Enterprise AI Knowledge Management Platform

<p align="center">
  <strong>An AI-powered knowledge management platform that transforms documents into searchable knowledge using Retrieval-Augmented Generation (RAG).</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-21-orange?style=for-the-badge&logo=openjdk" alt="Java 21" />
  <img src="https://img.shields.io/badge/Spring%20Boot-Backend-6DB33F?style=for-the-badge&logo=springboot" alt="Spring Boot Backend" />
  <img src="https://img.shields.io/badge/React-TypeScript-61DAFB?style=for-the-badge&logo=react" alt="React TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?style=for-the-badge&logo=postgresql" alt="PostgreSQL pgvector" />
  <img src="https://img.shields.io/badge/Ollama-Local%20LLM-black?style=for-the-badge" alt="Ollama Local LLM" />
</p>

---

## 📌 Overview

Enterprise AI Knowledge Management Platform is a full-stack application designed to make organizational knowledge accessible through AI-powered document search and conversational interactions.

It combines **Spring Boot, Retrieval-Augmented Generation (RAG), vector embeddings, and locally hosted Large Language Models (LLMs)** to provide context-aware answers grounded in uploaded documents.

Users can upload documents, organize their knowledge base, search semantically, and ask questions through an interactive AI chat interface.

## ✨ Key Features

| Feature                  | Description                                                         |
| ------------------------ | ------------------------------------------------------------------- |
| 📁 Document Management   | Upload, view, and manage documents through a centralized interface. |
| ⚙️ Document Processing   | Automated text extraction, chunking, and embedding generation.      |
| 🧠 RAG Pipeline          | Context-aware AI responses using retrieved document chunks.         |
| 🔍 Semantic Search       | Meaning-based document retrieval using PostgreSQL and pgvector.     |
| 💬 AI Conversations      | Interactive conversations with context from uploaded documents.     |
| ⚡ Real-Time Streaming    | Stream AI-generated responses using Server-Sent Events (SSE).       |
| 📚 Source Citations      | Display supporting document sources for generated answers.          |
| 🔐 JWT Authentication    | Secure authentication using Spring Security and stateless JWT.      |
| 👥 User Data Isolation   | Restrict document and conversation access to authorized users.      |
| 🖥️ Dashboard            | Centralized interface for knowledge and document management.        |
| 🤖 Local LLM Integration | Run AI inference locally using Ollama.                              |

## 🏗️ System Architecture

```mermaid
flowchart TB
    A[React Frontend] --> B[Spring Boot REST APIs]
    B --> C[Spring Security / JWT]
    B --> D[Document Management]
    B --> E[AI Conversation Service]

    D --> F[Document Processing]
    F --> G[Text Extraction]
    G --> H[Text Chunking]
    H --> I[Embedding Generation]
    I --> J[(PostgreSQL + pgvector)]

    E --> K[Semantic Retrieval]
    K --> J
    K --> L[Context Assembly]
    L --> M[Ollama LLM]
    M --> N[SSE Token Streaming]
    N --> A

    L --> O[Source Citations]
    O --> A
```

## 🧠 RAG Processing Pipeline

The platform follows a Retrieval-Augmented Generation workflow:

```mermaid
flowchart TD
    A[Document Upload] --> B[Text Extraction]
    B --> C[Text Chunking]
    C --> D[Embedding Generation]
    D --> E[(Vector Database)]

    F[User Question] --> G[Question Embedding]
    G --> H[Semantic Similarity Search]
    E --> H
    H --> I[Relevant Document Chunks]
    I --> J[Context Construction]
    J --> K[Local LLM - Ollama]
    K --> L[Grounded AI Response]
    L --> M[Source Citations]
```

### Processing Steps

1. **Document Upload:** Users upload documents through the frontend.
2. **Text Extraction:** Extract textual content from uploaded documents.
3. **Chunking:** Divide extracted content into smaller manageable chunks.
4. **Embedding Generation:** Convert chunks into vector representations.
5. **Vector Storage:** Store embeddings in PostgreSQL using pgvector.
6. **Semantic Retrieval:** Retrieve relevant chunks based on the user's question.
7. **Context Assembly:** Construct the LLM prompt using retrieved information.
8. **AI Generation:** Generate context-aware responses using Ollama.
9. **Source Attribution:** Return supporting document references with the response.

## ⚡ Real-Time AI Streaming

The application uses **Server-Sent Events (SSE)** to stream AI-generated responses incrementally.

Instead of waiting for the entire response, users can see generated tokens as they arrive.

Benefits:

- Improved perceived responsiveness.
- Incremental response rendering.
- Better conversational experience.
- Source information delivered alongside the completed response.

## 🔐 Security Architecture

Security is implemented using Spring Security and JWT-based authentication.

- Stateless authentication using JWT.
- Protected REST API endpoints.
- User-specific document access.
- User-specific conversation access.
- Authorization checks to prevent unauthorized resource access.

## 🛠️ Technology Stack

| Layer           | Technologies                   |
| --------------- | ------------------------------ |
| Backend         | Java, Spring Boot              |
| Frontend        | React, TypeScript              |
| UI Framework    | Material UI                    |
| Database        | PostgreSQL                     |
| Vector Database | pgvector                       |
| AI Integration  | Ollama                         |
| LLM             | Qwen3                          |
| AI Architecture | Retrieval-Augmented Generation |
| Authentication  | Spring Security, JWT           |
| Communication   | REST APIs, SSE                 |
| Build Tools     | Maven, npm                     |

## 📂 Application Modules

| Module              | Responsibility                      |
| ------------------- | ----------------------------------- |
| Authentication      | Registration, login, JWT validation |
| Dashboard           | Overview of knowledge management    |
| Document Management | Document upload and management      |
| Document Processing | Extraction, chunking, embeddings    |
| Knowledge Retrieval | Semantic similarity search          |
| AI Chat             | Conversations and RAG-based answers |
| Source Management   | Document references and citations   |

## 🚀 Getting Started

### Prerequisites

- Java 21
- Maven
- Node.js and npm
- PostgreSQL
- pgvector extension
- Ollama

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd enterprise-ai-platform
```

### 2. Configure PostgreSQL

Create a PostgreSQL database and enable pgvector:

```sql
CREATE DATABASE enterprise_ai;

CREATE EXTENSION IF NOT EXISTS vector;
```

Configure your database connection in the backend application configuration.

### 3. Configure Ollama

Install Ollama and download the required language model:

```bash
ollama pull qwen3:1.7b
```

Start the Ollama service:

```bash
ollama serve
```

Ensure the backend is configured to communicate with your local Ollama instance.

### 4. Start the Backend

```bash
cd backend
mvn spring-boot:run
```

Configure the required JWT secret and database credentials through environment variables.

### 5. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the frontend using the local URL displayed by Vite.

## 📸 Application Preview

Add screenshots of your implemented application here.

| Dashboard                | Document Management      |
| ------------------------ | ------------------------ |
|<img width="1920" height="912" alt="image" src="https://github.com/user-attachments/assets/df3c5501-318a-4196-88b9-950d9a9a7e33" /> | <img width="1907" height="906" alt="image" src="https://github.com/user-attachments/assets/814d5318-b482-4e10-b183-8e4fda19b222" />|

| AI Chat             | Source Citations         |
| ------------------- | ------------------------ |
| <img width="1907" height="911" alt="image" src="https://github.com/user-attachments/assets/ac037ebe-ddfd-40a9-8bcb-08ad00f9d4a4" />| <img width="1912" height="911" alt="image" src="https://github.com/user-attachments/assets/677bc71c-a3df-437c-b7ea-c078b579ef42" />|

## 🔮 Future Enhancements

Potential improvements for future development:

- Advanced hybrid search combining keyword and vector retrieval.
- Document-level access permissions.
- Support for additional LLM providers.
- Advanced conversation memory.
- RAG evaluation and retrieval quality monitoring.
- Document indexing performance optimization.

## 🎯 Project Highlights

- Full-stack enterprise application development.
- End-to-end RAG implementation.
- Local LLM integration without depending on hosted AI APIs for inference.
- Vector similarity search using PostgreSQL and pgvector.
- Real-time AI response streaming.
- Secure multi-user application architecture.

---

<p align="center">
  <strong>Built with Java, Spring Boot, React, PostgreSQL, and AI.</strong>
</p>

<p align="center">
  ⭐ If you find this project interesting, consider giving it a star!
</p>
