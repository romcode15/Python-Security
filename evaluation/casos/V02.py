import sqlite3
connection = sqlite3.connect(":memory:")
name = input()
connection.execute("SELECT name FROM users WHERE name = '" + name + "'")
