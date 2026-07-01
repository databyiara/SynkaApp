# Deployment Documentation

## Frontend
The frontend is configured for deployment to Vercel using the root `vercel.json` configuration.
* Build Command: `npm run build --prefix frontend`
* Output Directory: `frontend/dist`

## Backend
The backend can be deployed to Render, Railway, or Heroku.
* Entrypoint: `backend.main:app`
* Port: `8000` (or `PORT` env var)
