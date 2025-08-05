# -*- coding: utf-8 -*-
"""
Created on Sun Jul 27 00:04:20 2025

@author: Jocelyn
"""

from flask import Flask, render_template, request, jsonify
import webbrowser
import threading

app = Flask(__name__)

#@app.route('/',methods=['GET', 'POST'] )
@app.route('/')
def home():
    return render_template('frontPage.html')

@app.route('/firstTimeHB')
def firstTimeHB():
    return render_template('firstTimeHB.html')

@app.route('/secondHome')
def secondHome():
    return render_template('secondHome.html')

@app.route('/replacementHome')
def replacementHome():
    return render_template('replacementHome.html')

@app.route('/loan_form')
def loan_form():
    return render_template('loan_form.html')

# def form():
#     if request.method == 'POST':
#         # Get values from form
#         fed_Taxable_Income = request.form.get('fed_Taxable_Income')
#         num2 = request.form.get('num2')
#         fileStatus = request.form.get('fileStatus')
#         itemize_Flag = request.form.get('itemize_Flag')
#         if not fed_Taxable_Income or not num2 or not fileStatus or not itemize_Flag:
#             error = "Please fill out all fields."
#         else:
#             return f"""
#                 <h2>Form Submitted!</h2>
#                 <p>Amount: {fed_Taxable_Income}</p>
#                 <p>Quantity: {num2}</p>
#                 <p>Category: {fileStatus}</p>
#                 <p>Priority: {itemize_Flag}</p>
#                 <a href='/'>Go back</a>
#             """
#     return render_template('form.html')

# @app.route('/calculate', methods=['POST'])
# def calculate():
  #  data = request.get_json()

    # Extract inputs (make sure to validate in production!)
   # a = float(data.get('a', 0))
   # b = float(data.get('b', 0))

    # Example calculation: sum
    #result = a + b

    # return jsonify({'result': result})
def open_browser():
    webbrowser.open_new("http://127.0.0.1:5000/")

if __name__ == '__main__':
    threading.Timer(1.25, open_browser).start()
    app.run(debug=True)