FROM node:22-alpine

ENV NODE_ENV=production
ENV HOST=0.0.0.0

WORKDIR /app

COPY package.json ./
COPY src ./src
COPY public ./public
COPY samples ./samples
COPY README.md ./

RUN mkdir -p logs

EXPOSE 3000

CMD ["npm", "start"]
