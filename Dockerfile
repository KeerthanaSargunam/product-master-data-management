FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY *.js *.jsx *.css ./
RUN npm test && API_MODE=postgres npm run build && npm prune --omit=dev
ENV HOST=0.0.0.0
USER node
CMD ["node","server.js"]
