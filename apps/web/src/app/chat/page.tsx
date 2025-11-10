'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { chatWithData } from '@/lib/api'
import { Send, Database } from 'lucide-react'

interface Message {
  type: 'user' | 'assistant'
  content: string
  sql?: string
  results?: any[]
}

export default function ChatPage() {
  const [query, setQuery] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim() || loading) return

    const userMessage: Message = { type: 'user', content: query }
    setMessages((prev) => [...prev, userMessage])
    setQuery('')
    setLoading(true)

    try {
      const response = await chatWithData(query)
      const assistantMessage: Message = {
        type: 'assistant',
        content: `Found ${response.data.row_count} results`,
        sql: response.data.sql,
        results: response.data.results,
      }
      setMessages((prev) => [...prev, assistantMessage])
    } catch (error: any) {
      const errorMessage: Message = {
        type: 'assistant',
        content: `Error: ${error?.response?.data?.error || 'Failed to process query'}`,
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-full flex flex-col p-8">
      <div className="mb-6">
        <h2 className="text-3xl font-bold tracking-tight">Chat with Data</h2>
        <p className="text-muted-foreground">
          Ask questions about your data in natural language
        </p>
      </div>

      <Card className="flex-1 flex flex-col">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            AI-Powered Analytics
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col">
          {/* Messages */}
          <div className="flex-1 overflow-auto mb-4 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                <Database className="h-12 w-12 mb-4 opacity-50" />
                <p className="text-lg font-medium">Start a conversation</p>
                <p className="text-sm mt-2">Try asking:</p>
                <ul className="text-sm mt-2 space-y-1">
                  <li>&quot;Show me top 5 vendors by total spend&quot;</li>
                  <li>&quot;What are the pending invoices?&quot;</li>
                  <li>&quot;Calculate total invoices by month&quot;</li>
                </ul>
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg p-4 ${
                    message.type === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  }`}
                >
                  <p className="text-sm">{message.content}</p>

                  {message.sql && (
                    <div className="mt-4">
                      <p className="text-xs font-semibold mb-2">Generated SQL:</p>
                      <pre className="bg-black/10 p-3 rounded text-xs overflow-x-auto">
                        <code>{message.sql}</code>
                      </pre>
                    </div>
                  )}

                  {message.results && message.results.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs font-semibold mb-2">Results:</p>
                      <div className="bg-white rounded overflow-auto max-h-96">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              {Object.keys(message.results[0]).map((key) => (
                                <TableHead key={key} className="text-xs">
                                  {key}
                                </TableHead>
                              ))}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {message.results.map((row, rowIndex) => (
                              <TableRow key={rowIndex}>
                                {Object.values(row).map((value: any, cellIndex) => (
                                  <TableCell key={cellIndex} className="text-xs">
                                    {typeof value === 'object'
                                      ? JSON.stringify(value)
                                      : String(value)}
                                  </TableCell>
                                ))}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-muted rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                    <p className="text-sm">Processing your query...</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask a question about your data..."
              disabled={loading}
              className="flex-1"
            />
            <Button type="submit" disabled={loading || !query.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
