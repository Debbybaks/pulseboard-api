FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=10000 DATA_FILE=/app/data/polls.json
RUN mkdir -p /app/data && chown node:node /app/data
COPY --chown=node:node package.json server.mjs ./
USER node
EXPOSE 10000
CMD ["npm", "start"]
