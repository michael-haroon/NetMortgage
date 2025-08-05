from flask import Flask, render_template, request

app2 = Flask(__name__)

@app2.route('/', methods=['GET', 'POST'])
def index():
    if request.method == 'POST':
        # Get values from form
        num1 = request.form.get('num1')
        num2 = request.form.get('num2')
        dropdown1 = request.form.get('dropdown1')
        dropdown2 = request.form.get('dropdown2')
        if not num1 or not num2 or not dropdown1 or not dropdown2:
            error = "Please fill out all fields."
        else:
            return f"""
                <h2>Form Submitted!</h2>
                <p>Amount: {num1}</p>
                <p>Quantity: {num2}</p>
                <p>Category: {dropdown1}</p>
                <p>Priority: {dropdown2}</p>
                <a href='/'>Go back</a>
            """
    return render_template('form.html')  # Assumes your HTML is named 'form.html'

if __name__ == '__main__':
    app2.run(debug=True)
