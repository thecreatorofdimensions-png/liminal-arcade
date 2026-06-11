require 'webrick'

root = File.expand_path('./public')
server = WEBrick::HTTPServer.new(
  Port: 8000,
  DocumentRoot: root
)

trap('INT') { server.shutdown }

puts "Arcadia local server running at http://localhost:8000"
server.start
