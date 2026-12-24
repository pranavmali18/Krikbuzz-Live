FROM node:22-bookworm-slim
WORKDIR /app
COPY backend/package.json ./backend/
WORKDIR /app/backend
RUN npm install --omit=dev
COPY backend/ ./
COPY frontend/ /app/frontend/
ENV PORT=8080
RUN chown -R node:node /app
USER node
EXPOSE 8080
CMD ["npm","start"]
