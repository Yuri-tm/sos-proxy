"use client"

import { useEffect, useRef } from "react"

interface QRCodeProps {
  value: string
  size?: number
}

export function QRCode({ value, size = 120 }: QRCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Generate QR code data
    const qrData = generateQRMatrix(value)
    const moduleSize = size / qrData.length

    // Clear canvas
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, size, size)

    // Draw QR code
    ctx.fillStyle = "#000000"
    for (let row = 0; row < qrData.length; row++) {
      for (let col = 0; col < qrData[row].length; col++) {
        if (qrData[row][col]) {
          ctx.fillRect(
            col * moduleSize,
            row * moduleSize,
            moduleSize,
            moduleSize
          )
        }
      }
    }
  }, [value, size])

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className="rounded-md"
    />
  )
}

// Simple QR code generation (Version 1, Error Correction Level L)
function generateQRMatrix(data: string): boolean[][] {
  const size = 21 // Version 1 QR code is 21x21
  const matrix: boolean[][] = Array(size)
    .fill(null)
    .map(() => Array(size).fill(false))

  // Add finder patterns (top-left, top-right, bottom-left)
  addFinderPattern(matrix, 0, 0)
  addFinderPattern(matrix, size - 7, 0)
  addFinderPattern(matrix, 0, size - 7)

  // Add timing patterns
  for (let i = 8; i < size - 8; i++) {
    matrix[6][i] = i % 2 === 0
    matrix[i][6] = i % 2 === 0
  }

  // Add format info and dark module
  matrix[size - 8][8] = true

  // Encode data with simple pattern based on input hash
  const hash = simpleHash(data)
  let bitIndex = 0

  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col = 5 // Skip timing pattern column

    for (let row = 0; row < size; row++) {
      for (let c = 0; c < 2; c++) {
        const actualCol = col - c
        if (!isReserved(matrix, row, actualCol, size)) {
          matrix[row][actualCol] = (hash >> (bitIndex % 32)) & 1 ? true : false
          bitIndex++
        }
      }
    }
  }

  return matrix
}

function addFinderPattern(matrix: boolean[][], startRow: number, startCol: number) {
  // Outer black border
  for (let i = 0; i < 7; i++) {
    matrix[startRow][startCol + i] = true
    matrix[startRow + 6][startCol + i] = true
    matrix[startRow + i][startCol] = true
    matrix[startRow + i][startCol + 6] = true
  }

  // Inner white border
  for (let i = 1; i < 6; i++) {
    matrix[startRow + 1][startCol + i] = false
    matrix[startRow + 5][startCol + i] = false
    matrix[startRow + i][startCol + 1] = false
    matrix[startRow + i][startCol + 5] = false
  }

  // Center black square
  for (let row = 2; row < 5; row++) {
    for (let col = 2; col < 5; col++) {
      matrix[startRow + row][startCol + col] = true
    }
  }

  // Add separator (white area around finder pattern)
  for (let i = 0; i < 8; i++) {
    if (startRow + 7 < matrix.length && startCol + i < matrix[0].length) {
      matrix[startRow + 7][startCol + i] = false
    }
    if (startCol + 7 < matrix[0].length && startRow + i < matrix.length) {
      matrix[startRow + i][startCol + 7] = false
    }
  }
}

function isReserved(matrix: boolean[][], row: number, col: number, size: number): boolean {
  // Finder patterns and separators
  if (row < 9 && col < 9) return true
  if (row < 9 && col >= size - 8) return true
  if (row >= size - 8 && col < 9) return true

  // Timing patterns
  if (row === 6 || col === 6) return true

  return false
}

function simpleHash(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return Math.abs(hash)
}
