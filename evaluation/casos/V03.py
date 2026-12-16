import subprocess
argument = input()
subprocess.run("echo " + argument, shell=True)
