import random

words = ["apple", "chair", "grape", "plant", "smile"]
secret_word = random.choice(words)
max_guesses = 6

print("Guess the hidden five-letter word!")
print(f"You have {max_guesses} guesses.")

for attempt in range(max_guesses):
    guess = input(f"Guess {attempt + 1}: ").lower().strip()

    if len(guess) != 5 or not guess.isalpha():
        print("Please enter exactly five letters.")
        continue

    if guess == secret_word:
        print("You got it!")
        break

    # Show whether each letter is in the right place.
    feedback = ""
    for position in range(5):
        if guess[position] == secret_word[position]:
            feedback += "🟩"
        elif guess[position] in secret_word:
            feedback += "🟨"
        else:
            feedback += "⬜"

    print(feedback)
else:
    print(f"Out of guesses! The word was {secret_word}.")
    