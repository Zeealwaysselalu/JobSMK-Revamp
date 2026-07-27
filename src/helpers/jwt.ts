import jwt from 'jsonwebtoken'
import { jwtDecode } from 'jwt-decode'
import dotenv from 'dotenv'

dotenv.config()

const key = process.env.JWT_SECRET || ''

if (key === '') {
  throw new Error('JWT_KEY is not defined')
}

export const generateToken = (payload: object): string => {
  return jwt.sign(payload, key, {
    expiresIn: '7d'
  })
}

export const verifyToken = (token: string): object | string => {
  return jwt.verify(token, key)
}

export const decodeToken = <T>(token: string): T => {
  return jwtDecode<T>(token)
}
